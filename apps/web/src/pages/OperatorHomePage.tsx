import { useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { api, ApiError } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type { Order, OrderStatus } from '../lib/types';
import { useResource } from '../lib/useResource';
import { Button } from '../ui/Button';
import { useToast } from '../ui/Toast';
import { colors, Info, Message, PageHeader, PageSpinner, StatusTag, When } from '../ui/ui';

const tabs: { label: string; value: OrderStatus }[] = [
  { label: 'Pendentes', value: 'pendente' },
  { label: 'Aprovados', value: 'aprovado' },
  { label: 'Recusados', value: 'recusado' },
];

export function orderStatusColor(status: OrderStatus): string {
  if (status === 'aprovado') return colors.green;
  if (status === 'recusado') return colors.error;
  return colors.orange;
}

export function OperatorHomePage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { signOut } = useAuth();
  const [filter, setFilter] = useState<OrderStatus>('pendente');
  const [updating, setUpdating] = useState<Set<string>>(new Set());
  const [signingOut, setSigningOut] = useState(false);

  const { data: orders, error, loading, reload } = useResource(
    () => api.orders(filter),
    [filter],
  );

  async function decide(order: Order, status: 'aprovado' | 'recusado') {
    if (updating.has(order.id)) return;
    setUpdating((current) => new Set(current).add(order.id));
    try {
      await api.updateOrderStatus(order.id, status);
      toast(status === 'aprovado' ? 'Agendamento aprovado.' : 'Agendamento recusado.', 'success');
      await reload();
    } catch (err) {
      toast(
        `Não foi possível atualizar o agendamento: ${
          err instanceof ApiError ? err.message : 'erro inesperado'
        }`,
        'error',
      );
    } finally {
      setUpdating((current) => {
        const next = new Set(current);
        next.delete(order.id);
        return next;
      });
    }
  }

  async function logout() {
    setSigningOut(true);
    try {
      await signOut();
      navigate('/login', { replace: true });
    } catch {
      toast('Não foi possível sair da conta.', 'error');
      setSigningOut(false);
    }
  }

  return (
    <div className="page">
      <div className="container">
        <PageHeader
          title="Painel do operador"
          subtitle="Gerencie agendamentos e testes"
          actions={
            <Button icon="logout" disabled={signingOut} onClick={() => void logout()}>
              {signingOut ? 'Saindo...' : 'Sair'}
            </Button>
          }
        />

        <div className="wrap" style={{ marginBottom: 20 }}>
          {tabs.map((tab) => (
            <Button
              key={tab.value}
              kind="tab"
              selected={filter === tab.value}
              style={{ fontSize: 20, letterSpacing: 2, paddingInline: 22 }}
              onClick={() => setFilter(tab.value)}
            >
              {tab.label}
            </Button>
          ))}
          <span style={{ width: 6 }} />
          <Button kind="accent" icon="speed" onClick={() => navigate('/operador/dinamometro')}>
            Teste de dinamômetro
          </Button>
          <Button icon="history" onClick={() => navigate('/operador/historico')}>
            Histórico de testes
          </Button>
        </div>

        {loading && !orders ? (
          <PageSpinner />
        ) : error ? (
          <Message
            icon="error"
            color={colors.error}
            title="Não foi possível carregar"
            detail={error}
          />
        ) : !orders?.length ? (
          <Message
            icon="car"
            title="Nenhum agendamento"
            detail="Não há registros nesta lista."
          />
        ) : (
          <>
            <p className="label count">
              {orders.length} {orders.length === 1 ? 'agendamento' : 'agendamentos'}
            </p>
            <div className="list">
              {orders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  busy={updating.has(order.id)}
                  onOpen={() => navigate(`/operador/ordens/${order.id}`)}
                  onApprove={() => void decide(order, 'aprovado')}
                  onRefuse={() => void decide(order, 'recusado')}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function OrderCard({
  order,
  busy,
  onOpen,
  onApprove,
  onRefuse,
}: {
  order: Order;
  busy: boolean;
  onOpen: () => void;
  onApprove: () => void;
  onRefuse: () => void;
}) {
  const color = orderStatusColor(order.status);
  return (
    <article className="card" style={{ '--accent': color } as CSSProperties}>
      <div className="card__head">
        <h2 className="card__title">{order.nomeCliente}</h2>
        <StatusTag label={order.status} color={color} />
      </div>

      <div className="info-grid">
        <Info label="Modelo" value={order.modeloCarro || '-'} />
        <Info label="Placa" value={order.placa || '-'} plate />
        <Info label="Combustível" value={order.tipoCombustivel || '-'} />
        <Info label="Serviço" value={order.servicoExecutar || '-'} />
      </div>

      <hr className="divider" />

      <div className="wrap" style={{ justifyContent: 'space-between', gap: 14 }}>
        <When>{formatDateTime(order.dataAgendamento) ?? 'DATA NÃO INFORMADA'}</When>
        <div className="wrap">
          <Button kind="accent" icon="receipt" onClick={onOpen}>
            Ver orçamento
          </Button>
          {order.status === 'pendente' && (
            <>
              <Button kind="danger" disabled={busy} onClick={onRefuse}>
                Recusar
              </Button>
              <Button
                kind="primary"
                loading={busy}
                style={{ fontSize: 20, paddingInline: 24 }}
                onClick={onApprove}
              >
                Aprovar
              </Button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
