import { useNavigate } from 'react-router';
import { api } from '../lib/api';
import { formatDateTime } from '../lib/format';
import { useResource } from '../lib/useResource';
import { Button } from '../ui/Button';
import { colors, Message, PageHeader, Panel, Skeleton } from '../ui/ui';

const decimal = (value: number) => value.toFixed(1).replace('.', ',');

export function DynoHistoryPage() {
  const navigate = useNavigate();
  const { data: reports, error, loading, reload } = useResource(
    () => api.dynoReports(),
    [],
    'dynoReports',
  );
  const best = reports?.reduce((top, r) => (r.maxPower > (top?.maxPower ?? -1) ? r : top), reports[0]);

  return (
    <div className="page">
      <div className="container">
        <PageHeader
          title="Histórico de testes"
          subtitle="Resultados salvos dos arquivos importados, do mais recente para o mais antigo."
          actions={
            <Button kind="accent" icon="speed" onClick={() => navigate('/operador/dinamometro')}>
              Novo teste
            </Button>
          }
        />

        {loading && !reports ? (
          <Skeleton count={4} height={58} />
        ) : error ? (
          <Message
            icon="error"
            color={colors.error}
            title="Não foi possível carregar"
            detail={error}
            action={<Button onClick={() => void reload()}>Tentar de novo</Button>}
          />
        ) : !reports?.length ? (
          <Message
            icon="history"
            title="Nenhum teste ainda"
            detail="Importe um arquivo do dinamômetro e o resultado aparece aqui."
          />
        ) : (
          <>
            {best && (
              <div className="stats" style={{ marginBottom: 16 }}>
                <div className="stat">
                  <span className="label">Testes registrados</span>
                  <span className="stat__value">{reports.length}</span>
                </div>
                <div className="stat">
                  <span className="label">Maior potência</span>
                  <span className="stat__value" style={{ color: colors.orange }}>
                    {decimal(best.maxPower)} <span className="muted" style={{ fontSize: 15 }}>cv</span>
                  </span>
                  <span className="stat__hint">{best.vehicle}</span>
                </div>
              </div>
            )}
            <Panel flush>
              <div className="table-wrap">
                <table className="table table--cards">
                  <caption className="visually-hidden">Histórico de testes do dinamômetro</caption>
                  <thead>
                    <tr>
                      <th scope="col">Veículo</th>
                      <th scope="col">Placa</th>
                      <th scope="col" className="right">Potência</th>
                      <th scope="col" className="right">Torque</th>
                      <th scope="col" className="right">RPM do pico</th>
                      <th scope="col">Data</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.map((report) => (
                      <tr key={report.id}>
                        <td>
                          <span className="strong">{report.vehicle}</span>
                          {report.fileName && <span className="sub">{report.fileName}</span>}
                        </td>
                        <td data-label="Placa">
                          <span className="plate" style={{ fontSize: 15 }}>
                            {report.plate}
                          </span>
                        </td>
                        <td data-label="Potência" className="right num strong" style={{ color: 'var(--orange)' }}>
                          {decimal(report.maxPower)} cv
                        </td>
                        <td data-label="Torque" className="right num">
                          {decimal(report.maxTorque)} kgfm
                        </td>
                        <td data-label="RPM do pico" className="right num">
                          {report.peakRpm.toLocaleString('pt-BR')}
                        </td>
                        <td data-label="Data" className="num muted" style={{ whiteSpace: 'nowrap' }}>
                          {formatDateTime(report.testedAt)?.replace('  •  ', ' · ') ?? '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          </>
        )}
      </div>
    </div>
  );
}
