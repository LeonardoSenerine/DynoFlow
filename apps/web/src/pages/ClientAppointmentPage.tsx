import { useState, type FormEvent } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { api, ApiError } from '../lib/api';
import { toDateInput } from '../lib/format';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { useToast } from '../ui/Toast';
import { PageHeader, Panel, TextField } from '../ui/ui';

const fields = [
  { key: 'nomeCliente', label: 'Nome do cliente', hint: 'Informe o nome completo' },
  { key: 'modeloCarro', label: 'Modelo do carro', hint: 'Ex: BMW 320' },
  { key: 'placa', label: 'Placa', hint: 'Ex: ABC1D23', plate: true },
  {
    key: 'tipoCombustivel',
    label: 'Tipo de combustível',
    hint: 'Ex: Etanol, Gasolina Podium, Metanol',
  },
  {
    key: 'servicoExecutar',
    label: 'Modificações do carro',
    hint: 'Ex: Stage 2, Intake, Downpipe, Turbo',
  },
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
  const { profile, signOut } = useAuth();
  const toast = useToast();

  const emptyForm = (): Record<Key, string> => ({
    nomeCliente: profile?.displayName ?? '',
    modeloCarro: '',
    placa: profile?.vehiclePlate ?? '',
    tipoCombustivel: '',
    servicoExecutar: '',
  });

  const [form, setForm] = useState<Record<Key, string>>(emptyForm);
  const [errors, setErrors] = useState<Partial<Record<Key | 'when', string>>>({});
  const [date, setDate] = useState(() => defaultDate());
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
      found.when = 'Escolha uma data e horário que ainda não passaram.';
    }
    setErrors(found);
    if (Object.keys(found).length) return;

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
      toast('Agendamento enviado para aprovação.', 'success');
      setForm(emptyForm());
      setDate(defaultDate());
      setTime(DEFAULT_TIME);
    } catch (error) {
      toast(
        error instanceof ApiError
          ? `Não foi possível salvar o agendamento: ${error.message}`
          : 'Não foi possível salvar o agendamento.',
        'error',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="stack" style={{ minHeight: '100vh' }}>
      <div className="page" style={{ flex: 1 }}>
        <div className="container form">
          <PageHeader
            title="Novo agendamento"
            subtitle="Agende a sua puxada no dinamômetro"
            actions={
              <Button icon="logout" onClick={() => void signOut()}>
                Sair
              </Button>
            }
          />

          <div className="stack" style={{ gap: 18 }}>
            <Panel title="Dados do carro">
              {fields.map((field) => (
                <TextField
                  key={field.key}
                  label={field.label}
                  placeholder={field.hint}
                  plate={'plate' in field}
                  value={form[field.key]}
                  onChange={(e) =>
                    setForm((current) => ({ ...current, [field.key]: e.target.value }))
                  }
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
                      onChange={(e) => setDate(e.target.value)}
                    />
                  </span>
                  <Icon name="calendar" />
                </label>
                <label className="schedule-card">
                  <span className="schedule-card__texts">
                    <span className="label">Hora</span>
                    <input
                      type="time"
                      required
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                    />
                  </span>
                  <Icon name="schedule" />
                </label>
              </div>
              {errors.when && (
                <p className="field__error" role="alert" style={{ marginTop: 10 }}>
                  {errors.when}
                </p>
              )}
              <div className="notice" style={{ marginTop: 20 }}>
                <strong>Aguardando aprovação</strong>
                Seu pedido será enviado para a nossa equipe para análise.
              </div>
            </Panel>
          </div>
        </div>
      </div>

      <div className="confirm-bar">
        <div className="container form">
          <Button type="submit" kind="primary" size="xl" block loading={saving}>
            Confirmar agendamento
          </Button>
        </div>
      </div>
    </form>
  );
}
