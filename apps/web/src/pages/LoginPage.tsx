import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { homeFor, SignInError, useAuth } from '../auth/AuthProvider';
import { prefetch } from '../routes';
import { Button } from '../ui/Button';
import { useToast } from '../ui/Toast';
import { Brand, focusFirstError, TextField } from '../ui/ui';

export function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const formRef = useRef<HTMLFormElement>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  useEffect(() => {
    document.title = 'Entrar · Dyno Flow';
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (loading) return;

    const found: typeof errors = {};
    if (!email.trim()) found.email = 'Informe seu e-mail.';
    else if (!email.includes('@')) found.email = 'E-mail inválido.';
    if (!password) found.password = 'Informe sua senha.';
    setErrors(found);
    if (Object.keys(found).length) {
      focusFirstError(formRef.current ?? document);
      return;
    }

    setLoading(true);
    // Começa a baixar a tela inicial enquanto o login acontece.
    prefetch('overview');
    try {
      const profile = await signIn(email.trim(), password);
      navigate(homeFor(profile.role), { replace: true });
    } catch (error) {
      toast(error instanceof SignInError ? error.message : 'Não foi possível entrar. Tente novamente.', 'error');
      setLoading(false);
    }
  }

  return (
    <div className="cover">
      <div className="cover__image" aria-hidden="true" />
      <div className="cover__shade" aria-hidden="true" />
      <main className="cover__content">
        <div className="hero">
          <Brand />
          <p className="hero__title" aria-hidden="true">
            <span>Teste. Ajuste.</span>
            <span className="accent">Acelera.</span>
          </p>
          <p className="hero__text">Agende o dinamômetro e acompanhe cada passada.</p>
        </div>

        <section className="auth-panel" aria-labelledby="login-title">
          <form ref={formRef} className="auth-panel__body" onSubmit={submit} noValidate>
            <h1 className="auth-panel__title" id="login-title">
              Entrar
            </h1>
            <p className="auth-panel__lead">Use o e-mail e a senha do seu cadastro.</p>

            <TextField
              label="E-mail"
              type="email"
              autoComplete="email"
              inputMode="email"
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
            />
            <TextField
              label="Senha"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              action={
                <Button
                  kind="ghost"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? 'Ocultar' : 'Mostrar'}
                </Button>
              }
            />

            <div style={{ marginTop: 22 }}>
              <Button type="submit" kind="primary" size="lg" block loading={loading}>
                Entrar
              </Button>
            </div>
            <p className="auth-panel__alt">
              Ainda não tem conta?{' '}
              <button type="button" className="link-btn" onClick={() => navigate('/cadastro')}>
                Criar conta
              </button>
            </p>
          </form>
        </section>
      </main>
    </div>
  );
}
