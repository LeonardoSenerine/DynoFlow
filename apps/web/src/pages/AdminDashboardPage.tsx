import { memo } from 'react';
import { formatMoney } from '../lib/format';
import { colors, PageHeader, Panel, Section, StatusTag } from '../ui/ui';

// ATENÇÃO: números de EXEMPLO (como no app Flutter). Ainda não existe
// coleção de faturamento/caixa no Firestore.
const kpis = [
  { label: 'Faturamento bruto', value: 84750, detail: '+12,8% sobre setembro', hero: true },
  { label: 'Lucro líquido estimado', value: 32640, detail: 'Margem de 38,5%', color: colors.green },
  { label: 'Ticket médio por carro', value: 2825, detail: '30 veículos atendidos' },
  { label: 'A receber', value: 12480, detail: '4 pagamentos pendentes', color: colors.orange },
];

const revenue = {
  values: [42, 51, 47, 68, 61, 84.75],
  labels: ['Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out'],
  target: 68,
};

const sources = [
  { name: 'Remaps', percentage: 58, color: 'var(--orange)' },
  { name: 'Teste de dinamômetro', percentage: 24, color: 'var(--text)' },
  { name: 'Diagnósticos', percentage: 11, color: 'var(--text-3)' },
  { name: 'Outros serviços', percentage: 7, color: 'var(--orange-deep)' },
];

const cashFlow = [
  { date: '27/10', client: 'Rafael Monteiro', vehicle: 'BMW 320i 2.0', service: 'Stage 2 + downpipe', paid: true, amount: 4850 },
  { date: '27/10', client: 'Camila Duarte', vehicle: 'Golf GTI 2.0 TSI', service: 'Acerto em dinamômetro', paid: true, amount: 2200 },
  { date: '26/10', client: 'André Carvalho', vehicle: 'Civic Si 1.5T', service: 'Remap + revisão', paid: false, amount: 3650 },
  { date: '26/10', client: 'Felipe Nogueira', vehicle: 'Audi S3 2.0 TFSI', service: 'Teste de dinamômetro — 2h', paid: true, amount: 980 },
  { date: '25/10', client: 'Mariana Costa', vehicle: 'Mercedes A250', service: 'Stage 1 + diagnóstico', paid: false, amount: 2780 },
  { date: '24/10', client: 'Bruno Almeida', vehicle: 'Porsche 718 Cayman', service: 'Acerto custom + rolo', paid: true, amount: 5900 },
  { date: '23/10', client: 'Lucas Ferreira', vehicle: 'Subaru WRX 2.0T', service: 'Remap Stage 1', paid: true, amount: 2450 },
];

export function AdminDashboardPage() {
  return (
    <div className="page">
      <div className="container wide">
        <PageHeader
          title="Financeiro"
          subtitle="Outubro de 2026"
          actions={<span className="example-note">Dados de exemplo</span>}
        />

        <div className="kpis">
          {kpis.map((kpi) => (
            <div key={kpi.label} className={`kpi ${kpi.hero ? 'kpi--hero' : ''}`}>
              <span className="label">{kpi.label}</span>
              <span className="kpi__value">{formatMoney(kpi.value)}</span>
              <span className="kpi__detail" style={{ color: kpi.hero ? undefined : kpi.color ?? colors.muted }}>
                {kpi.detail}
              </span>
            </div>
          ))}
        </div>

        <Section title="Receita">
          <div className="charts">
            <Panel title="Últimos 6 meses" subtitle="Receita mensal em milhares de reais">
              <RevenueChart {...revenue} />
              <div className="legend">
                <span className="legend__item">
                  <span className="legend__mark" style={{ background: 'var(--orange)' }} />
                  Receita
                </span>
                <span className="legend__item">
                  <span className="legend__mark legend__mark--dashed" />
                  Meta (R$ 68 mil)
                </span>
              </div>
            </Panel>
            <Panel title="Origem da receita" subtitle="Participação de cada serviço no mês">
              <div className="stack" style={{ gap: 14 }}>
                {sources.map((source) => (
                  <div key={source.name}>
                    <div className="row" style={{ justifyContent: 'space-between', fontSize: 14 }}>
                      <span>{source.name}</span>
                      <span className="num muted">{source.percentage}%</span>
                    </div>
                    <div className="bar" aria-hidden="true">
                      <span style={{ width: `${source.percentage}%`, background: source.color }} />
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        </Section>

        <Section title="Fluxo de caixa">
          <Panel flush footer={`${cashFlow.length} movimentações`}>
            <div className="table-wrap">
              <table className="table">
                <caption className="visually-hidden">Movimentações de outubro (dados de exemplo)</caption>
                <thead>
                  <tr>
                    <th scope="col">Data</th>
                    <th scope="col">Cliente</th>
                    <th scope="col">Serviço</th>
                    <th scope="col">Status</th>
                    <th scope="col" className="right">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {cashFlow.map((entry, i) => (
                    <tr key={i}>
                      <td className="num muted">{entry.date}</td>
                      <td>
                        <span className="strong">{entry.client}</span>
                        <span className="sub">{entry.vehicle}</span>
                      </td>
                      <td>{entry.service}</td>
                      <td>
                        <StatusTag
                          label={entry.paid ? 'Pago' : 'Pendente'}
                          color={entry.paid ? colors.green : colors.orange}
                        />
                      </td>
                      <td className="right num strong">{formatMoney(entry.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </Section>
      </div>
    </div>
  );
}

const RevenueChart = memo(function RevenueChart({
  values,
  labels,
  target,
}: {
  values: number[];
  labels: string[];
  target: number;
}) {
  const width = 700;
  const height = 240;
  const left = 44;
  const right = 8;
  const top = 12;
  const bottom = 28;
  const max = 100;
  const plotW = width - left - right;
  const plotH = height - top - bottom;
  const x = (i: number) => left + (plotW * i) / (values.length - 1);
  const y = (v: number) => top + plotH - plotH * Math.min(Math.max(v / max, 0), 1);
  const points = values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  const area = `${x(0)},${top + plotH} ${points} ${x(values.length - 1)},${top + plotH}`;
  const summary = labels
    .map((label, i) => `${label}: R$ ${values[i].toLocaleString('pt-BR')} mil`)
    .join('; ');

  return (
    <svg
      className="chart-svg"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Receita mensal. ${summary}. Meta de R$ ${target} mil.`}
    >
      <defs>
        <linearGradient id="rev-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff5a1f" stopOpacity="0.25" />
          <stop offset="1" stopColor="#ff5a1f" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 25, 50, 75, 100].map((tick) => (
        <g key={tick}>
          <line x1={left} x2={width - right} y1={y(tick)} y2={y(tick)} stroke="var(--line)" />
          <text x={left - 8} y={y(tick) + 4} textAnchor="end" fontSize="11" fill="var(--text-3)">
            {tick}k
          </text>
        </g>
      ))}
      <line
        x1={left}
        x2={width - right}
        y1={y(target)}
        y2={y(target)}
        stroke="var(--text)"
        strokeOpacity="0.45"
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />
      <polygon points={area} fill="url(#rev-fill)" />
      <polyline points={points} fill="none" stroke="var(--orange)" strokeWidth="2.5" strokeLinejoin="round" />
      {values.map((v, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(v)} r="4" fill="var(--bg)" stroke="var(--orange)" strokeWidth="2" />
          <text x={x(i)} y={height - 6} textAnchor="middle" fontSize="12" fill="var(--text-2)">
            {labels[i]}
          </text>
        </g>
      ))}
    </svg>
  );
});
