import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { api, ApiError } from '../lib/api';
import { isValidPlate, normalizePlate } from '../lib/format';
import { Button } from '../ui/Button';
import { useToast } from '../ui/Toast';
import { Brand, Field, TextField } from '../ui/ui';

type Kind = 'cliente' | 'operador';
type Errors = Partial<
  Record<'name' | 'email' | 'phone' | 'plate' | 'password' | 'confirm', string>
>;

export function RegisterPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [kind, setKind] = useState<Kind>('cliente');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [plate, setPlate] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  function validate(): Errors {
    const found: Errors = {};
    if (name.trim().length < 3) found.name = 'Informe seu nome.';
    if (!email.trim()) found.email = 'Informe seu e-mail.';
    else if (!email.includes('@')) found.email = 'E-mail inválido.';
    if (phone.replace(/\D/g, '').length < 10) found.phone = 'Informe o telefone com DDD.';
    if (kind === 'cliente' && !isValidPlate(plate)) found.plate = 'Informe uma placa válida.';
    if (password.length < 6) found.password = 'A senha precisa ter pelo menos 6 caracteres.';
    if (confirm !== password) found.confirm = 'As senhas não são iguais.';
    return found;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (loading) return;
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      const result = await api.register({
        displayName: name.trim(),
        email: email.trim(),
        phoneNumber: phone.trim(),
        role: kind,
        vehiclePlate: kind === 'cliente' ? normalizePlate(plate) : undefined,
        password,
      });
      toast(result.message, 'success');
      navigate('/login');
    } catch (error) {
      toast(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível concluir o cadastro. Tente novamente.',
        'error',
      );
      setLoading(false);
    }
  }

  return (
    <div className="cover">
      <div className="cover__image" />
      <div className="cover__shade" />
      <main className="cover__content cover__content--register">
        <div className="hero">
          <Button icon="arrowBack" onClick={() => navigate('/login')}>
            Voltar
          </Button>
          <div className="hero__brand">
            <Brand />
          </div>
          <h1 className="hero__title">
            <span>Entre para</span>
            <span className="accent">o grid.</span>
          </h1>
          <p className="hero__text">
            Crie seu perfil para acompanhar agendamentos e serviços.
          </p>
        </div>

        <section className="panel">
          <div className="auth-panel__tag">CADASTRO</div>
          <form className="auth-panel__body" onSubmit={submit} noValidate>
            <h2 className="auth-panel__title">Criar conta</h2>
            <p className="muted" style={{ marginTop: 8, marginBottom: 18 }}>
              Preencha seus dados para solicitar acesso.
            </p>
            <p className="notice" style={{ marginBottom: 24 }}>
              Seu cadastro será analisado pelo administrador antes de ser liberado.
            </p>

            <Field label="Tipo de cadastro">
              <div className="tabs">
                <Button kind="tab" selected={kind === 'cliente'} onClick={() => setKind('cliente')}>
                  Cliente
                </Button>
                <Button
                  kind="tab"
                  selected={kind === 'operador'}
                  onClick={() => setKind('operador')}
                >
                  Funcionário
                </Button>
              </div>
            </Field>

            <div style={{ height: 20 }} />
            <TextField
              label="Nome completo"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={errors.name}
            />
            <TextField
              label="E-mail"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
            />
            <TextField
              label="Telefone com DDD"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              error={errors.phone}
            />
            {kind === 'cliente' && (
              <TextField
                label="Placa do carro"
                plate
                placeholder="ABC1D23"
                maxLength={8}
                value={plate}
                onChange={(e) => setPlate(e.target.value.toUpperCase())}
                error={errors.plate}
              />
            )}
            <TextField
              label="Senha"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              action={
                <Button kind="ghost" onClick={() => setShowPassword((v) => !v)}>
                  {showPassword ? 'Ocultar' : 'Ver'}
                </Button>
              }
            />
            <TextField
              label="Confirmar senha"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              error={errors.confirm}
            />

            <div style={{ marginTop: 26 }}>
              <Button type="submit" kind="primary" size="lg" block loading={loading}>
                Enviar cadastro
              </Button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}
