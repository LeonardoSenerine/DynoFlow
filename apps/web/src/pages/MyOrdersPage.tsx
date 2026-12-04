import { useNavigate } from 'react-router';
import { api } from '../lib/api';
import { formatDateTime, formatMoney } from '../lib/format';
import { orderStatus } from '../lib/status';
import { useResource } from '../lib/useResource';
import { Button } from '../ui/Button';
import { colors, Info, Message, PageHeader, Skeleton, StatusTag, When } from '../ui/ui';

export function MyOrdersPage() {
  const navigate = useNavigate();
  const { data: orders, error, loading, reload } = useResource(() => api.myOrders(), [], 'myOrders');

  return (
    <div className="page">
      <div className="container narrow">
        <PageHeader
          title="Meus agendamentos"
          subtitle="Acompanhe a análise dos seus pedidos."
          actions={
            <Button kind="primary" icon="calendarAdd" onClick={() => navigate('/cliente')}>
              Novo agendamento
            </Button>
          }
        />

        {loading && !orders ? (
          <Skeleton count={2} height={150} />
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
            icon="calendar"
            title="Você ainda não agendou"
            detail="Reserve um horário no dinamômetro em poucos passos."
            action={
              <Button kind="primary" onClick={() => navigate('/cliente')}>
                Agendar agora
              </Button>
            }
          />
        ) : (
          <div className="list">
            {orders.map((order) => {
              const status = orderStatus[order.status];
              const total = order.valorPecas + order.valorMaoDeObra;
              return (
                <article key={order.id} className="card" aria-label={`Agendamento ${order.modeloCarro}`}>
                  <div className="card__head">
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h2 className="card__title">{order.modeloCarro}</h2>
                      <When>{formatDateTime(order.dataAgendamento)?.replace('  •  ', ' às ') ?? '—'}</When>
                    </div>
                    <StatusTag label={status.label} color={status.color} />
                  </div>
                  <div className="info-grid">
                    <Info label="Placa" value={order.placa} plate />
                    <Info label="Serviço" value={order.servicoExecutar} />
                    {total > 0 && <Info label="Orçamento" value={formatMoney(total)} />}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
