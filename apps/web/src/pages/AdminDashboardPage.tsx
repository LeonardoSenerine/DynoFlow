import { useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { api } from '../lib/api';
import { formatMoney } from '../lib/format';
import { useResource } from '../lib/useResource';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { colors, PageHeader, Panel, SectionHeading, StatusTag } from '../ui/ui';

// ATENÇÃO: os números deste painel são DADOS DE EXEMPLO, como no app
// Flutter. Ainda não há coleção de faturamento/caixa no Firestore.
const kpis = [
  {
    label: 'Faturamento bruto (mês)',
    value: 84750,
    detail: '▲ +12,8% vs. mês anterior',
    hero: true,
  },
  {
    label: 'Lucro líquido estimado',
    value: 32640,
    detail: 'Margem operacional de 38,5%',
    color: colors.green,
  },
  { label: 'Ticket médio por carro', value: 2825, detail: '30 veículos atendidos' },
  {
    label: 'Orçamentos a receber',
    value: 12480,
    detail: '4 pagamentos pendentes',
    color: colors.orange,
  },
];

const revenue = { values: [42, 51, 47, 68, 61, 84.75], labels: ['MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT'], target: 68 };

const sources = [
  { name: 'Remaps', percentage: 58, color: 'var(--orange)' },
  { name: 'Teste de dinamômetro', percentage: 24, color: 'var(--paper)' },
  { name: 'Diagnósticos', percentage: 11, color: 'var(--muted)' },
  { name: 'Outros serviços', percentage: 7, color: 'var(--orange-deep)' },
];

const cashFlow = [
  { date: '27 out, 2026', client: 'Rafael Monteiro', vehicle: 'BMW 320i 2.0', service: 'Stage 2 + downpipe', paid: true, amount: 4850 },
  { date: '27 out, 2026', client: 'Camila Duarte', vehicle: 'Golf GTI 2.0 TSI', service: 'Acerto em dinamômetro', paid: true, amount: 2200 },
  { date: '26 out, 2026', client: 'André Carvalho', vehicle: 'Civic Si 1.5T', service: 'Remap + revisão', paid: false, amount: 3650 },
  { date: '26 out, 2026', client: 'Felipe Nogueira', vehicle: 'Audi S3 2.0 TFSI', service: 'Teste de dinamômetro — 2h', paid: true, amount: 980 },
  { date: '25 out, 2026', client: 'Mariana Costa', vehicle: 'Mercedes A250', service: 'Stage 1 + diagnóstico', paid: false, amount: 2780 },
  { date: '24 out, 2026', client: 'Bruno Almeida', vehicle: 'Porsche 718 Cayman', service: 'Acerto custom + rolo', paid: true, amount: 5900 },
  { date: '23 out, 2026', client: 'Lucas Ferreira', vehicle: 'Subaru WRX 2.0T', service: 'Remap Stage 1', paid: true, amount: 2450 },
];

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { data: pending } = useResource(() => api.pendingCount(), []);
  const count = pending?.count ?? 0;

  return (
    <div className="page">
      <div className="container wide">
        <PageHeader
          title="Painel gerencial"
          subtitle="Gestão da oficina  •  Outubro de 2026"
          actions={
            <>
              <span
                className="display"
                style={{ padding: '12px 16px', border: '1px solid var(--line)', fontSize: 20, letterSpacing: 2 }}
              >
                OUT / 2026
              </span>
              <Button
                kind="primary"
                trailingIcon="arrowForward"
                style={{ height: 50, fontSize: 20, letterSpacing: 2, paddingInline: 22 }}
                onClick={() => navigate('/admin/orcamentos')}
              >
                Orçamentos
              </Button>
              <button
                type="button"
                className="btn badge-btn"
                title="Cadastros pendentes"
                aria-label={`Cadastros pendentes: ${count}`}
                onClick={() => navigate('/admin/pendentes')}
              >
                <Icon name="bell" />
                {count > 0 && <span className="badge">{count}</span>}
              </button>
              <Button icon="logout" style={{ height: 50 }} onClick={() => void signOut()}>
                Sair
              </Button>
            </>
          }
        />

        <SectionHeading
          title="Visão financeira"
          subtitle="Indicadores consolidados de outubro de 2026 (dados de exemplo)"
        />
        <div className="kpis">
          {kpis.map((kpi) => (
            <div key={kpi.label} className={`kpi ${kpi.hero ? 'kpi--hero' : ''}`}>
              <span className="label" style={{ fontSize: 12 }}>
                {kpi.label}
              </span>
              <span className="kpi__value">{formatMoney(kpi.value)}</span>
              <span className="kpi__detail" style={{ color: kpi.hero ? undefined : kpi.color ?? colors.muted }}>
                {kpi.detail}
              </span>
            </div>
          ))}
        </div>

        <SectionHeading title="Desempenho da receita" subtitle="Evolução e composição do faturamento" />
        <div className="charts">
          <Panel title="Faturamento nos últimos 6 meses" subtitle="Receita mensal consolidada">
            <RevenueChart {...revenue} />
            <div className="legend">
              <span className="legend__item">
                <span className="legend__mark" style={{ background: 'var(--orange)' }} />
                <span className="label">Receita total</span>
              </span>
              <span className="legend__item">
                <span className="legend__mark legend__mark--dashed" />
                <span className="label">Meta mensal</span>
              </span>
            </div>
          </Panel>
          <Panel title="Origem da receita" subtitle="Distribuição do faturamento no mês">
            <Donut />
            {sources.map((source) => (
              <div className="source-row" key={source.name}>
                <span style={{ width: 10, height: 10, background: source.color }} />
                <span className="muted">{source.name}</span>
                <span className="display" style={{ fontSize: 20 }}>
                  {source.percentage}%
                </span>
              </div>
            ))}
          </Panel>
        </div>

        <SectionHeading title="Fluxo de caixa" subtitle="Movimentações financeiras da oficina" />
        <Panel flush>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  {['Data', 'Cliente', 'Veículo', 'Serviço', 'Status'].map((h) => (
                    <th key={h} className="label">
                      {h}
                    </th>
                  ))}
                  <th className="label" style={{ textAlign: 'right' }}>
                    Valor (R$)
                  </th>
                </tr>
              </thead>
              <tbody>
                {cashFlow.map((entry, i) => (
                  <tr key={i}>
                    <td style={{ color: 'var(--muted)' }}>{entry.date}</td>
                    <td style={{ fontWeight: 700 }}>{entry.client}</td>
                    <td>{entry.vehicle}</td>
                    <td style={{ color: 'var(--muted)' }}>{entry.service}</td>
                    <td>
                      <StatusTag
                        label={entry.paid ? 'Pago' : 'Pendente'}
                        color={entry.paid ? colors.green : colors.orange}
                      />
                    </td>
                    <td className="num">{formatMoney(entry.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="table-foot label">{cashFlow.length} movimentações exibidas</div>
        </Panel>
      </div>
    </div>
  );
}

function RevenueChart({ values, labels, target }: { values: number[]; labels: string[]; target: number }) {
  const width = 700;
  const height = 250;
  const left = 60;
  const right = 10;
  const top = 14;
  const bottom = 30;
  const max = 100;
  const plotW = width - left - right;
  const plotH = height - top - bottom;
  const x = (i: number) => left + (plotW * i) / (values.length - 1);
  const y = (v: number) => top + plotH - (plotH * Math.min(Math.max(v / max, 0), 1));
  const points = values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  const area = `${x(0)},${top + plotH} ${points} ${x(values.length - 1)},${top + plotH}`;

  return (
    <svg className="chart-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Faturamento mensal">
      <defs>
        <linearGradient id="rev-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff5a1f" stopOpacity="0.28" />
          <stop offset="1" stopColor="#ff5a1f" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 1, 2, 3, 4].map((tick) => {
        const ty = top + plotH - (plotH * tick) / 4;
        return (
          <g key={tick}>
            <line x1={left} x2={width - right} y1={ty} y2={ty} stroke="var(--line)" />
            <text x={left - 8} y={ty + 4} textAnchor="end" fontSize="10" fill="var(--muted)">
              R$ {tick * 25}k
            </text>
          </g>
        );
      })}
      <line
        x1={left}
        x2={width - right}
        y1={y(target)}
        y2={y(target)}
        stroke="var(--paper)"
        strokeOpacity="0.5"
        strokeWidth="1.5"
        strokeDasharray="6 6"
      />
      <polygon points={area} fill="url(#rev-fill)" />
      <polyline points={points} fill="none" stroke="var(--orange)" strokeWidth="3" strokeLinejoin="miter" />
      {values.map((v, i) => (
        <g key={i}>
          <rect x={x(i) - 5.5} y={y(v) - 5.5} width="11" height="11" fill="var(--asphalt)" stroke="var(--orange)" strokeWidth="2.5" />
          <text x={x(i)} y={height - 8} textAnchor="middle" fontSize="11" fill="var(--muted)">
            {labels[i]}
          </text>
        </g>
      ))}
    </svg>
  );
}

function Donut() {
  const size = 184;
  const r = size / 2 - 18;
  const c = 2 * Math.PI * r;
  const gap = 0.05 * r;
  let offset = 0;

  return (
    <div style={{ display: 'grid', placeItems: 'center', height: 196, position: 'relative' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth="20" />
        {sources.map((s) => {
          const length = (s.percentage / 100) * c;
          const dash = Math.max(length - gap, 0);
          const el = (
            <circle
              key={s.name}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth="20"
              strokeDasharray={`${dash} ${c - dash}`}
              strokeDashoffset={-(offset + gap / 2)}
            />
          );
          offset += length;
          return el;
        })}
      </svg>
      <div style={{ position: 'absolute', textAlign: 'center' }}>
        <div className="display" style={{ fontSize: 30 }}>
          R$ 84,7 MIL
        </div>
        <div className="label" style={{ fontSize: 10, marginTop: 6 }}>
          Receita total
        </div>
      </div>
    </div>
  );
}
