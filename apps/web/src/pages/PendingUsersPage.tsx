import { useState } from 'react';
import { api, ApiError } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type { UserProfile } from '../lib/types';
import { useResource } from '../lib/useResource';
import { Button } from '../ui/Button';
import { useToast } from '../ui/Toast';
import {
  colors,
  ConfirmDialog,
  Info,
  Message,
  PageHeader,
  PageSpinner,
  StatusTag,
} from '../ui/ui';

export function PendingUsersPage() {
  const { data: users, setData, error, loading } = useResource(() => api.pendingUsers(), []);

  const removeFromList = (uid: string) =>
    setData((current) => current?.filter((user) => user.uid !== uid) ?? null);

  return (
    <div className="page">
      <div className="container narrow">
        <PageHeader
          title="Cadastros pendentes"
          subtitle="Pessoas aguardando liberação de acesso"
          back={{ label: 'Voltar', to: '/admin' }}
        />
        {loading && !users ? (
          <PageSpinner />
        ) : error ? (
          <Message icon="person" color={colors.error} title="Não foi possível carregar" detail={error} />
        ) : !users?.length ? (
          <Message
            icon="person"
            title="Nenhum cadastro pendente"
            detail="Ninguém está aguardando liberação."
          />
        ) : (
          <>
            <p className="label count">
              {users.length} {users.length === 1 ? 'cadastro' : 'cadastros'}
            </p>
            <div className="list">
              {users.map((user) => (
                <PendingUserCard key={user.uid} user={user} onDone={() => removeFromList(user.uid)} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function PendingUserCard({ user, onDone }: { user: UserProfile; onDone: () => void }) {
  const toast = useToast();
  const askedEmployee = user.role === 'operador';
  // O admin só pode liberar como cliente ou funcionário.
  const [role, setRole] = useState<'cliente' | 'operador'>(askedEmployee ? 'operador' : 'cliente');
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const created = formatDateTime(user.createdAt);

  async function decide(approve: boolean) {
    setConfirming(false);
    setBusy(true);
    try {
      await api.reviewUser(user.uid, approve ? { decision: 'aprovar', role } : { decision: 'recusar' });
      toast(approve ? 'Cadastro aprovado.' : 'Cadastro recusado.', 'success');
      onDone();
    } catch (error) {
      toast(
        error instanceof ApiError ? error.message : 'Não foi possível salvar. Tente novamente.',
        'error',
      );
      setBusy(false);
    }
  }

  return (
    <article className="card">
      <div className="card__head">
        <h2 className="card__title">{user.displayName}</h2>
        <StatusTag label={askedEmployee ? 'Funcionário' : 'Cliente'} color={colors.muted} />
      </div>

      <div className="info-wrap">
        {user.email && <Info label="E-mail" value={user.email} />}
        {user.phoneNumber && <Info label="Telefone" value={user.phoneNumber} />}
        {user.vehiclePlate && <Info label="Placa" value={user.vehiclePlate} plate />}
        {created && <Info label="Cadastro em" value={created} />}
      </div>

      <hr className="divider" />

      <p className="label" style={{ marginBottom: 8 }}>
        Liberar como
      </p>
      <div className="tabs">
        <Button kind="tab" selected={role === 'cliente'} disabled={busy} onClick={() => setRole('cliente')}>
          Cliente
        </Button>
        <Button kind="tab" selected={role === 'operador'} disabled={busy} onClick={() => setRole('operador')}>
          Funcionário
        </Button>
      </div>

      <div className="row" style={{ gap: 12, marginTop: 18 }}>
        <Button kind="danger" block style={{ flex: 1, height: 52 }} disabled={busy} onClick={() => setConfirming(true)}>
          Recusar
        </Button>
        <Button kind="primary" size="lg" block style={{ flex: 2, height: 52 }} loading={busy} onClick={() => void decide(true)}>
          Aprovar
        </Button>
      </div>

      <ConfirmDialog
        open={confirming}
        title="Recusar cadastro?"
        text="A pessoa continuará sem acesso ao app."
        confirmLabel="Recusar"
        onCancel={() => setConfirming(false)}
        onConfirm={() => void decide(false)}
      />
    </article>
  );
}
