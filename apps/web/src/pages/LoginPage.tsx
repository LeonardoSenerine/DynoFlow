import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { homeFor, SignInError, useAuth } from '../auth/AuthProvider';
import { Button } from '../ui/Button';
import { useToast } from '../ui/Toast';
import { Brand, TextField } from '../ui/ui';

export function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (loading) return;

    const found: typeof errors = {};
    if (!email.trim()) found.email = 'Informe seu e-mail.';
    else if (!email.includes('@')) found.email = 'E-mail inválido.';
    if (!password) found.password = 'Informe sua senha.';
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      const profile = await signIn(email.trim(), password);
      navigate(homeFor(profile.role), { replace: true });
    } catch (error) {
      toast(
        error instanceof SignInError
          ? error.message
          : 'Não foi possível entrar. Tente novamente.',
        'error',
      );
      setLoading(false);
    }
  }

  return (
    <div className="cover">
      <div className="cover__image" />
      <div className="cover__shade" />
      <main className="cover__content">
        <div className="hero">
          <Brand />
          <h1 className="hero__title" style={{ marginTop: 36 }}>
            <span>Teste. Ajuste.</span>
            <span className="accent">Acelera.</span>
          </h1>
          <p className="hero__text">Agende o dinamômetro e acompanhe cada passada.</p>
        </div>

        <section className="panel">
          <div className="auth-panel__tag">ACESSO</div>
          <form className="auth-panel__body" onSubmit={submit} noValidate>
            <h2 className="auth-panel__title">Entrar</h2>
            <p className="muted" style={{ marginTop: 8, marginBottom: 26 }}>
              Use o e-mail e a senha do seu cadastro.
            </p>

            <TextField
              label="E-mail"
              type="email"
              autoComplete="email"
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
                <Button kind="ghost" onClick={() => setShowPassword((v) => !v)}>
                  {showPassword ? 'Ocultar' : 'Ver'}
                </Button>
              }
            />

            <div className="stack" style={{ gap: 12, marginTop: 26 }}>
              <Button type="submit" kind="primary" size="lg" block loading={loading}>
                Entrar
              </Button>
              <Button block onClick={() => navigate('/cadastro')}>
                Criar conta
              </Button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}
