import type { CSSProperties } from 'react';
import { api } from '../lib/api';
import { formatDateTime } from '../lib/format';
import { useResource } from '../lib/useResource';
import { colors, Message, PageHeader, PageSpinner, StatusTag, When } from '../ui/ui';

export function DynoHistoryPage() {
  const { data: reports, error, loading } = useResource(() => api.dynoReports(), []);

  return (
    <div className="page">
      <div className="container narrow">
        <PageHeader
          title="Histórico de testes"
          subtitle="Resultados dos testes concluídos"
          back={{ label: 'Voltar', to: '/operador' }}
        />
        {loading && !reports ? (
          <PageSpinner />
        ) : error ? (
          <Message icon="error" color={colors.error} title="Não foi possível carregar" detail={error} />
        ) : !reports?.length ? (
          <Message
            icon="history"
            title="Nenhum teste no histórico"
            detail="Os testes concluídos aparecerão aqui."
          />
        ) : (
          <>
            <p className="label count">
              {reports.length} {reports.length === 1 ? 'teste' : 'testes'}
            </p>
            <div className="list">
              {reports.map((report) => (
                <article
                  key={report.id}
                  className="card"
                  style={{ '--accent': colors.green } as CSSProperties}
                >
                  <div className="card__head">
                    <h2 className="card__title" style={{ fontSize: 32 }}>
                      {report.vehicle}
                    </h2>
                    <StatusTag label="Concluído" color={colors.green} />
                  </div>
                  <div style={{ marginTop: 14 }}>
                    <span className="plate">{report.plate}</span>
                  </div>
                  <hr className="divider" />
                  <div className="history-metrics">
                    <HistoryMetric label="Potência máxima" value={report.maxPower.toFixed(1)} unit="CV" color={colors.orange} />
                    <HistoryMetric label="Torque máximo" value={report.maxTorque.toFixed(1)} unit="Kgf.m" />
                    <HistoryMetric label="RPM do pico" value={String(report.peakRpm)} unit="RPM" />
                  </div>
                  <div style={{ marginTop: 22 }}>
                    <When>{formatDateTime(report.testedAt) ?? 'Data não informada'}</When>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function HistoryMetric({
  label,
  value,
  unit,
  color = colors.paper,
}: {
  label: string;
  value: string;
  unit: string;
  color?: string;
}) {
  return (
    <div className="history-metric">
      <span className="label">{label}</span>
      <div className="row" style={{ alignItems: 'baseline', gap: 8, marginTop: 8 }}>
        <span className="display" style={{ color }}>
          {value}
        </span>
        <span className="label" style={{ fontSize: 12 }}>
          {unit}
        </span>
      </div>
    </div>
  );
}
