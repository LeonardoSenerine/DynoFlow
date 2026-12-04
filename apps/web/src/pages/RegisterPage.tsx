import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { api, ApiError } from '../lib/api';
import { isValidPlate, normalizePlate } from '../lib/format';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { useToast } from '../ui/Toast';
import { Brand, focusFirstError, TextField } from '../ui/ui';

type Kind = 'cliente' | 'operador';
type Errors = Partial<Record<'name' | 'email' | 'phone' | 'plate' | 'password' | 'confirm', string>>;

export function RegisterPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const formRef = useRef<HTMLFormElement>(null);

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

  useEffect(() => {
    document.title = 'Criar conta · Dyno Flow';
  }, []);

  function validate(): Errors {
    const found: Errors = {};
    if (name.trim().length < 3) found.name = 'Informe seu nome.';
    if (!email.trim()) found.email = 'Informe seu e-mail.';
    else if (!email.includes('@')) found.email = 'E-mail inválido.';
    if (phone.replace(/\D/g, '').length < 10) found.phone = 'Informe o telefone com DDD.';
    if (kind === 'cliente' && !isValidPlate(plate)) found.plate = 'Placa inválida. Ex.: ABC1D23 ou ABC1234.';
    if (password.length < 6) found.password = 'Use pelo menos 6 caracteres.';
    if (confirm !== password) found.confirm = 'As senhas não são iguais.';
    return found;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (loading) return;
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) {
      focusFirstError(formRef.current ?? document);
      return;
    }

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
        error instanceof ApiError ? error.message : 'Não foi possível concluir o cadastro. Tente novamente.',
        'error',
      );
      setLoading(false);
    }
  }

  return (
    <div className="cover">
      <div className="cover__image" aria-hidden="true" />
      <div className="cover__shade" aria-hidden="true" />
      <main className="cover__content cover__content--register">
        <div className="hero">
          <button type="button" className="back-link" onClick={() => navigate('/login')}>
            <Icon name="arrowBack" />
            Voltar para o login
          </button>
          <Brand />
          <p className="hero__title" aria-hidden="true">
            <span>Entre para</span>
            <span className="accent">o grid.</span>
          </p>
          <p className="hero__text">Crie seu perfil para acompanhar agendamentos e serviços.</p>
        </div>

        <section className="auth-panel" aria-labelledby="register-title">
          <form ref={formRef} className="auth-panel__body" onSubmit={submit} noValidate>
            <h1 className="auth-panel__title" id="register-title">
              Criar conta
            </h1>
            <p className="auth-panel__lead">O administrador libera o acesso depois de analisar o cadastro.</p>

            <fieldset style={{ border: 0, padding: 0, margin: '0 0 16px' }}>
              <legend className="label" style={{ color: 'var(--text)', fontSize: 13, marginBottom: 6 }}>
                Eu sou
              </legend>
              <div className="segmented segmented--block">
                <Button kind="tab" selected={kind === 'cliente'} onClick={() => setKind('cliente')}>
                  Cliente
                </Button>
                <Button kind="tab" selected={kind === 'operador'} onClick={() => setKind('operador')}>
                  Funcionário
                </Button>
              </div>
            </fieldset>

            <TextField label="Nome completo" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
            <TextField
              label="E-mail"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
            />
            <TextField
              label="Telefone"
              type="tel"
              autoComplete="tel"
              placeholder="(11) 99999-0000"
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
                autoComplete="off"
                value={plate}
                onChange={(e) => setPlate(e.target.value.toUpperCase())}
                error={errors.plate}
              />
            )}
            <TextField
              label="Senha"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              hint="Pelo menos 6 caracteres."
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
            <TextField
              label="Confirmar senha"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              error={errors.confirm}
            />

            <div style={{ marginTop: 22 }}>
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
