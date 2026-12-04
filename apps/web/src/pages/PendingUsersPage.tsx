import { useState } from 'react';
import { api, ApiError } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type { UserProfile } from '../lib/types';
import { useResource } from '../lib/useResource';
import { Button } from '../ui/Button';
import { useToast } from '../ui/Toast';
import { colors, ConfirmDialog, Info, Message, PageHeader, Skeleton, StatusTag } from '../ui/ui';

export function PendingUsersPage() {
  const { data: users, setData, error, loading, reload } = useResource(
    () => api.pendingUsers(),
    [],
    'pendingUsers',
  );

  const removeFromList = (uid: string) =>
    setData((current) => current?.filter((user) => user.uid !== uid) ?? null);

  return (
    <div className="page">
      <div className="container narrow">
        <PageHeader
          title="Cadastros"
          subtitle="Pessoas aguardando liberação de acesso, das mais antigas para as mais novas."
        />
        {loading && !users ? (
          <Skeleton count={2} height={210} />
        ) : error ? (
          <Message
            icon="error"
            color={colors.error}
            title="Não foi possível carregar"
            detail={error}
            action={<Button onClick={() => void reload()}>Tentar de novo</Button>}
          />
        ) : !users?.length ? (
          <Message icon="users" title="Tudo em dia" detail="Ninguém está aguardando liberação." />
        ) : (
          <>
            <p className="count" aria-live="polite">
              {users.length} {users.length === 1 ? 'cadastro aguardando' : 'cadastros aguardando'}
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
  const created = formatDateTime(user.createdAt)?.replace('  •  ', ' às ');

  async function decide(approve: boolean) {
    setConfirming(false);
    setBusy(true);
    try {
      await api.reviewUser(user.uid, approve ? { decision: 'aprovar', role } : { decision: 'recusar' });
      toast(`${user.displayName}: cadastro ${approve ? 'aprovado' : 'recusado'}.`, 'success');
      onDone();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : 'Não foi possível salvar. Tente novamente.', 'error');
      setBusy(false);
    }
  }

  return (
    <article className="card" aria-label={`Cadastro de ${user.displayName}`}>
      <div className="card__head">
        <div style={{ flex: 1, minWidth: 0 }}>
          <h2 className="card__title">{user.displayName}</h2>
          {created && <p className="muted" style={{ fontSize: 13 }}>Pedido em {created}</p>}
        </div>
        <StatusTag label={askedEmployee ? 'Pediu acesso de funcionário' : 'Pediu acesso de cliente'} color={colors.blue} />
      </div>

      <div className="info-wrap">
        {user.email && <Info label="E-mail" value={user.email} />}
        {user.phoneNumber && <Info label="Telefone" value={user.phoneNumber} />}
        {user.vehiclePlate && <Info label="Placa" value={user.vehiclePlate} plate />}
      </div>

      <hr className="divider" />

      <div className="wrap" style={{ justifyContent: 'space-between', gap: 12 }}>
        <div className="row" style={{ gap: 10 }}>
          <span className="label" id={`role-${user.uid}`}>
            Liberar como
          </span>
          <div className="segmented" role="group" aria-labelledby={`role-${user.uid}`}>
            <Button kind="tab" selected={role === 'cliente'} disabled={busy} onClick={() => setRole('cliente')}>
              Cliente
            </Button>
            <Button kind="tab" selected={role === 'operador'} disabled={busy} onClick={() => setRole('operador')}>
              Funcionário
            </Button>
          </div>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <Button kind="danger" disabled={busy} onClick={() => setConfirming(true)}>
            Recusar
          </Button>
          <Button kind="primary" loading={busy} onClick={() => void decide(true)}>
            Aprovar
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirming}
        title={`Recusar o cadastro de ${user.displayName}?`}
        text="A pessoa continua sem acesso ao app. Essa decisão não pode ser desfeita por aqui."
        confirmLabel="Recusar cadastro"
        onCancel={() => setConfirming(false)}
        onConfirm={() => void decide(false)}
      />
    </article>
  );
}
