import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api, ApiError } from '../lib/api';
import { formatDateTime } from '../lib/format';
import { orderStatus } from '../lib/status';
import type { Order, OrderStatus } from '../lib/types';
import { useResource } from '../lib/useResource';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { useToast } from '../ui/Toast';
import { colors, Message, PageHeader, Panel, Skeleton, StatusTag } from '../ui/ui';

const tabs: OrderStatus[] = ['pendente', 'aprovado', 'recusado'];
const tabLabel: Record<OrderStatus, string> = {
  pendente: 'Pendentes',
  aprovado: 'Aprovados',
  recusado: 'Recusados',
};

export function OperatorHomePage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [filter, setFilter] = useState<OrderStatus>('pendente');
  const [updating, setUpdating] = useState<Set<string>>(new Set());

  const { data: orders, setData, error, loading, reload } = useResource(
    () => api.orders(filter),
    [filter],
    `orders:${filter}`,
  );

  async function decide(order: Order, status: 'aprovado' | 'recusado') {
    if (updating.has(order.id)) return;
    setUpdating((current) => new Set(current).add(order.id));
    try {
      await api.updateOrderStatus(order.id, status);
      // Sai da lista na hora; a próxima visita já busca do servidor.
      setData((current) => current?.filter((o) => o.id !== order.id) ?? null);
      toast(
        `${order.nomeCliente}: agendamento ${status === 'aprovado' ? 'aprovado' : 'recusado'}.`,
        'success',
      );
    } catch (err) {
      toast(
        `Não foi possível atualizar: ${err instanceof ApiError ? err.message : 'erro inesperado'}`,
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

  return (
    <div className="page">
      <div className="container">
        <PageHeader
          title="Agendamentos"
          subtitle="Aprove os pedidos e monte o orçamento de cada carro."
          actions={
            <Button kind="accent" icon="speed" onClick={() => navigate('/operador/dinamometro')}>
              Teste de dinamômetro
            </Button>
          }
        />

        <div className="wrap" style={{ marginBottom: 14, justifyContent: 'space-between' }}>
          <div className="segmented" role="group" aria-label="Filtrar por status">
            {tabs.map((tab) => (
              <Button key={tab} kind="tab" selected={filter === tab} onClick={() => setFilter(tab)}>
                {tabLabel[tab]}
              </Button>
            ))}
          </div>
          {orders && (
            <p className="muted" aria-live="polite">
              {orders.length} {orders.length === 1 ? 'agendamento' : 'agendamentos'}
            </p>
          )}
        </div>

        {loading && !orders ? (
          <Skeleton count={4} height={64} />
        ) : error ? (
          <Message
            icon="error"
            color={colors.error}
            title="Não foi possível carregar"
            detail={error}
            action={<Button onClick={() => void reload()}>Tentar de novo</Button>}
          />
        ) : !orders?.length ? (
          <Message
            icon="car"
            title={`Nenhum agendamento ${tabLabel[filter].toLowerCase().replace(/s$/, '')}`}
            detail="Quando houver, ele aparece aqui."
          />
        ) : (
          <Panel flush>
            <div className="table-wrap">
              <table className="table table--cards">
                <caption className="visually-hidden">Agendamentos {tabLabel[filter].toLowerCase()}</caption>
                <thead>
                  <tr>
                    <th scope="col">Cliente</th>
                    <th scope="col">Placa</th>
                    <th scope="col">Serviço</th>
                    <th scope="col">Data</th>
                    <th scope="col">Status</th>
                    <th scope="col" className="right">
                      <span className="visually-hidden">Ações</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => {
                    const busy = updating.has(order.id);
                    const status = orderStatus[order.status];
                    return (
                      <tr key={order.id}>
                        <td>
                          <Link
                            to={`/operador/ordens/${order.id}`}
                            className="strong"
                            style={{ textDecoration: 'none' }}
                          >
                            {order.nomeCliente}
                          </Link>
                          <span className="sub">
                            {order.modeloCarro} · {order.tipoCombustivel}
                          </span>
                        </td>
                        <td data-label="Placa">
                          <span className="plate" style={{ fontSize: 15 }}>
                            {order.placa || '-'}
                          </span>
                        </td>
                        <td data-label="Serviço" style={{ maxWidth: 260 }}>
                          {order.servicoExecutar || '-'}
                        </td>
                        <td data-label="Data" className="num" style={{ whiteSpace: 'nowrap' }}>
                          {formatDateTime(order.dataAgendamento)?.replace('  •  ', ' · ') ?? '—'}
                        </td>
                        <td>
                          <StatusTag label={status.label} color={status.color} />
                        </td>
                        <td>
                          <div className="row-actions">
                            {order.status === 'pendente' && (
                              <>
                                <Button kind="danger" disabled={busy} onClick={() => void decide(order, 'recusado')}>
                                  Recusar
                                </Button>
                                <Button kind="primary" loading={busy} onClick={() => void decide(order, 'aprovado')}>
                                  Aprovar
                                </Button>
                              </>
                            )}
                            <Link
                              to={`/operador/ordens/${order.id}`}
                              className="btn btn--ghost btn--icon"
                              aria-label={`Abrir orçamento de ${order.nomeCliente}`}
                              title="Abrir orçamento"
                            >
                              <Icon name="chevronRight" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
        )}
      </div>
    </div>
  );
}
