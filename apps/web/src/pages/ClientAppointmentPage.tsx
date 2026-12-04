import { useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { api, ApiError } from '../lib/api';
import { toDateInput } from '../lib/format';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { useToast } from '../ui/Toast';
import { focusFirstError, PageHeader, Panel, TextField } from '../ui/ui';

const fields = [
  { key: 'nomeCliente', label: 'Seu nome', hint: 'Nome completo', autoComplete: 'name' },
  { key: 'modeloCarro', label: 'Modelo do carro', hint: 'Ex.: BMW 320i' },
  { key: 'placa', label: 'Placa', hint: 'ABC1D23', plate: true },
  { key: 'tipoCombustivel', label: 'Combustível', hint: 'Ex.: etanol, gasolina Podium, metanol' },
  { key: 'servicoExecutar', label: 'Modificações do carro', hint: 'Ex.: stage 2, intake, downpipe, turbo' },
] as const;

type Key = (typeof fields)[number]['key'];

const DEFAULT_TIME = '14:30';

/** Hoje, se ainda dá tempo do horário padrão; senão, amanhã. */
function defaultDate(): string {
  const date = new Date();
  const [hour, minute] = DEFAULT_TIME.split(':').map(Number);
  if (date.getHours() * 60 + date.getMinutes() >= hour * 60 + minute) {
    date.setDate(date.getDate() + 1);
  }
  return toDateInput(date);
}

export function ClientAppointmentPage() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const formRef = useRef<HTMLFormElement>(null);

  const [form, setForm] = useState<Record<Key, string>>(() => ({
    nomeCliente: profile?.displayName ?? '',
    modeloCarro: '',
    placa: profile?.vehiclePlate ?? '',
    tipoCombustivel: '',
    servicoExecutar: '',
  }));
  const [errors, setErrors] = useState<Partial<Record<Key | 'when', string>>>({});
  const [date, setDate] = useState(defaultDate);
  const [time, setTime] = useState(DEFAULT_TIME);
  const [saving, setSaving] = useState(false);

  const today = toDateInput(new Date());
  const lastDay = toDateInput(new Date(Date.now() + 365 * 24 * 60 * 60 * 1000));

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;

    const found: typeof errors = {};
    for (const field of fields) {
      if (!form[field.key].trim()) found[field.key] = `Informe ${field.label.toLowerCase()}.`;
    }
    const scheduled = new Date(`${date}T${time}`);
    if (Number.isNaN(scheduled.getTime())) {
      found.when = 'Escolha a data e o horário.';
    } else if (scheduled.getTime() < Date.now()) {
      found.when = 'Esse horário já passou. Escolha outro.';
    }
    setErrors(found);
    if (Object.keys(found).length) {
      focusFirstError(formRef.current ?? document);
      return;
    }

    setSaving(true);
    try {
      await api.createOrder({
        nomeCliente: form.nomeCliente.trim(),
        modeloCarro: form.modeloCarro.trim(),
        placa: form.placa.trim().toUpperCase(),
        tipoCombustivel: form.tipoCombustivel.trim(),
        servicoExecutar: form.servicoExecutar.trim(),
        dataAgendamento: scheduled.toISOString(),
      });
      toast('Pedido enviado. A equipe vai analisar e confirmar.', 'success');
      navigate('/cliente/agendamentos');
    } catch (error) {
      toast(
        error instanceof ApiError
          ? `Não foi possível enviar: ${error.message}`
          : 'Não foi possível enviar o agendamento.',
        'error',
      );
      setSaving(false);
    }
  }

  return (
    <div className="page">
      <div className="container form">
        <PageHeader title="Novo agendamento" subtitle="Reserve um horário no dinamômetro." />

        <form ref={formRef} onSubmit={submit} noValidate className="stack" style={{ gap: 16 }}>
          <Panel title="Carro">
            {fields.map((field) => (
              <TextField
                key={field.key}
                label={field.label}
                placeholder={field.hint}
                plate={'plate' in field}
                autoComplete={'autoComplete' in field ? field.autoComplete : 'off'}
                maxLength={'plate' in field ? 8 : undefined}
                value={form[field.key]}
                onChange={(e) => setForm((current) => ({ ...current, [field.key]: e.target.value }))}
                error={errors[field.key]}
              />
            ))}
          </Panel>

          <Panel title="Data e horário">
            <div className="grid-2">
              <label className="schedule-card">
                <span className="schedule-card__texts">
                  <span className="label">Data</span>
                  <input
                    type="date"
                    required
                    min={today}
                    max={lastDay}
                    value={date}
                    aria-invalid={Boolean(errors.when)}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </span>
                <Icon name="calendar" />
              </label>
              <label className="schedule-card">
                <span className="schedule-card__texts">
                  <span className="label">Horário</span>
                  <input type="time" required value={time} onChange={(e) => setTime(e.target.value)} />
                </span>
                <Icon name="schedule" />
              </label>
            </div>
            {errors.when && (
              <p className="field__error" style={{ marginTop: 10 }}>
                {errors.when}
              </p>
            )}
            <p className="notice" style={{ marginTop: 16 }}>
              <strong>Sujeito a aprovação</strong>
              Você acompanha o status em “Meus agendamentos”.
            </p>
          </Panel>

          <div className="confirm-bar">
            <Button type="submit" kind="primary" size="xl" block loading={saving}>
              Enviar pedido
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
