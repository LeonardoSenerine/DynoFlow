import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api, ApiError } from '../lib/api';
import { auth } from '../lib/firebase';
import type { Role, UserProfile } from '../lib/types';

interface AuthState {
  /** true até descobrir se há sessão salva. */
  loading: boolean;
  profile: UserProfile | null;
  signIn: (email: string, password: string) => Promise<UserProfile>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export class SignInError extends Error {}

/** Confere se a ficha pode entrar no app; senão, explica o motivo. */
function assertCanEnter(profile: UserProfile): asserts profile is UserProfile & { role: Role } {
  if (profile.status !== 'liberado') {
    throw new SignInError(
      profile.status === 'recusado'
        ? 'Seu cadastro foi recusado. Fale com o administrador.'
        : 'Seu cadastro está aguardando liberação do administrador.',
    );
  }
  if (!profile.role) {
    throw new SignInError('Perfil não reconhecido. Fale com o administrador.');
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setProfile(null);
        setLoading(false);
        return;
      }
      try {
        const me = await api.me();
        assertCanEnter(me);
        setProfile(me);
      } catch {
        // Sessão antiga de alguém que não pode entrar: encerra.
        await firebaseSignOut(auth).catch(() => undefined);
        setProfile(null);
      } finally {
        setLoading(false);
      }
    });
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
      const code = (error as { code?: string }).code ?? '';
      if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found' ||
        code === 'auth/invalid-email'
      ) {
        throw new SignInError('E-mail ou senha incorretos.');
      }
      if (code === 'auth/too-many-requests') {
        throw new SignInError('Muitas tentativas. Aguarde um pouco e tente de novo.');
      }
      if (code === 'auth/network-request-failed') {
        throw new SignInError('Sem conexão. Verifique a internet e tente de novo.');
      }
      throw new SignInError('Não foi possível entrar. Tente novamente.');
    }

    try {
      const me = await api.me();
      assertCanEnter(me);
      setProfile(me);
      return me;
    } catch (error) {
      await firebaseSignOut(auth).catch(() => undefined);
      setProfile(null);
      if (error instanceof SignInError || error instanceof ApiError) {
        throw new SignInError(error.message);
      }
      throw new SignInError('Não foi possível entrar. Tente novamente.');
    }
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    setProfile(null);
  }, []);

  const value = useMemo(
    () => ({ loading, profile, signIn, signOut }),
    [loading, profile, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth fora do AuthProvider');
  return context;
}

/** Tela inicial de cada papel. */
export function homeFor(role: Role | null | undefined): string {
  switch (role) {
    case 'admin':
      return '/admin';
    case 'operador':
      return '/operador';
    case 'cliente':
      return '/cliente';
    default:
      return '/login';
  }
}
