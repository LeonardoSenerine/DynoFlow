import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { api } from '../lib/api';
import { formatDateTime } from '../lib/format';
import { dateParts, orderStatus, todayLabel } from '../lib/status';
import type { OrderStatus } from '../lib/types';
import { useResource } from '../lib/useResource';
import { Icon } from '../ui/Icon';
import { colors, Message, PageHeader, Panel, Skeleton, StatusTag } from '../ui/ui';

export function OverviewPage() {
  const { profile } = useAuth();
  const { data, error, loading, reload } = useResource(() => api.overview(), [], 'overview');
  const firstName = profile?.displayName.split(' ')[0] ?? '';

  return (
    <div className="page">
      <div className="container wide">
        <PageHeader title={`Olá, ${firstName}`} subtitle={todayLabel()} />

        {loading && !data ? (
          <Skeleton count={3} height={140} />
        ) : error || !data ? (
          <Message
            icon="error"
            color={colors.error}
            title="Não foi possível carregar a visão geral"
            detail={error}
            action={
              <button type="button" className="btn" onClick={() => void reload()}>
                Tentar de novo
              </button>
            }
          />
        ) : (
          <>
            <div className="stats">
              <Stat to="/operador" label="Aguardando aprovação" value={data.orders.pendente} hint="agendamentos pendentes" tone={colors.orange} />
              <Stat label="Aprovados" value={data.orders.aprovado} hint="agendamentos no total" />
              <Stat to="/operador/historico" label="Testes no dinamômetro" value={data.dynoTests} hint="registrados no histórico" />
              {data.pendingUsers !== null && (
                <Stat to="/admin/pendentes" label="Cadastros" value={data.pendingUsers} hint="aguardando liberação" tone={data.pendingUsers > 0 ? colors.orange : undefined} />
              )}
            </div>

            <div className="overview">
              <Panel
                title="Próximos agendamentos"
                subtitle="Pendentes e aprovados, por data"
                flush
                trailing={
                  <Link to="/operador" className="btn btn--ghost">
                    Ver todos
                  </Link>
                }
              >
                {data.upcoming.length === 0 ? (
                  <p className="muted" style={{ padding: 20 }}>
                    Nenhum agendamento futuro.
                  </p>
                ) : (
                  <ul className="agenda">
                    {data.upcoming.map((order) => {
                      const when = dateParts(order.dataAgendamento);
                      const status = orderStatus[order.status];
                      return (
                        <li key={order.id}>
                          <Link to={`/operador/ordens/${order.id}`} className="agenda__item">
                            <span className="agenda__date" aria-hidden="true">
                              <span className="agenda__day">{when?.day ?? '--'}</span>
                              <span className="agenda__month">{when?.month}</span>
                            </span>
                            <span style={{ minWidth: 0 }}>
                              <span style={{ display: 'block', fontWeight: 600 }}>{order.nomeCliente}</span>
                              <span className="muted" style={{ fontSize: 13 }}>
                                {order.modeloCarro} · {when?.weekdayTime}
                                <span className="visually-hidden">, {formatDateTime(order.dataAgendamento)}</span>
                              </span>
                            </span>
                            <StatusTag label={status.label} color={status.color} />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Panel>

              <div className="stack" style={{ gap: 16 }}>
                <Panel title="Agendamentos por status">
                  <StatusBars counts={data.orders} />
                </Panel>

                <Panel
                  title="Últimos testes"
                  flush
                  trailing={
                    <Link to="/operador/dinamometro" className="btn btn--ghost">
                      <Icon name="speed" />
                      Novo teste
                    </Link>
                  }
                >
                  {data.recentReports.length === 0 ? (
                    <p className="muted" style={{ padding: 20 }}>
                      Nenhum teste registrado ainda.
                    </p>
                  ) : (
                    <table className="table">
                      <caption className="visually-hidden">Últimos testes do dinamômetro</caption>
                      <thead>
                        <tr>
                          <th scope="col">Veículo</th>
                          <th scope="col" className="right">Potência</th>
                          <th scope="col" className="right">Torque</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.recentReports.map((report) => (
                          <tr key={report.id}>
                            <td>
                              <span className="strong">{report.vehicle}</span>
                              <span className="sub">{report.plate}</span>
                            </td>
                            <td className="right num">{report.maxPower.toFixed(1)} cv</td>
                            <td className="right num">{report.maxTorque.toFixed(1)} kgfm</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </Panel>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  hint,
  to,
  tone,
}: {
  label: string;
  value: number;
  hint: string;
  to?: string;
  tone?: string;
}) {
  const content = (
    <>
      <span className="label">{label}</span>
      <span className="stat__value" style={{ color: tone }}>
        {value}
      </span>
      <span className="stat__hint">{hint}</span>
    </>
  );
  return to ? (
    <Link to={to} className="stat">
      {content}
    </Link>
  ) : (
    <div className="stat">{content}</div>
  );
}

function StatusBars({ counts }: { counts: Record<OrderStatus, number> }) {
  const total = Math.max(1, counts.pendente + counts.aprovado + counts.recusado);
  return (
    <div className="stack" style={{ gap: 14 }}>
      {(Object.keys(orderStatus) as OrderStatus[]).map((key) => {
        const value = counts[key];
        const pct = Math.round((value / total) * 100);
        return (
          <div key={key}>
            <div className="row" style={{ justifyContent: 'space-between', fontSize: 14 }}>
              <span>{orderStatus[key].label}</span>
              <span className="num muted">
                {value} · {pct}%
              </span>
            </div>
            <div
              className="bar"
              role="meter"
              aria-label={orderStatus[key].label}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              style={{ '--tone': orderStatus[key].color } as CSSProperties}
            >
              <span style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
