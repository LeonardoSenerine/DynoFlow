import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { api, ApiError } from '../lib/api';
import {
  decodeDynoFile,
  DynoFormatError,
  parseDynoData,
  peaks,
  type DynoReading,
} from '../lib/dynoParser';
import { Button } from '../ui/Button';
import { useToast } from '../ui/Toast';
import { PageHeader, Panel } from '../ui/ui';

const MAX_RPM = 8000;
const RPM_STEP = 220;

export function DynoTestPage() {
  const toast = useToast();
  const timer = useRef<number | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const [current, setCurrent] = useState<DynoReading>({ rpm: 0, torque: 0, power: 0 });
  const [readings, setReadings] = useState<DynoReading[]>([]);
  const [scale, setScale] = useState<DynoReading[]>([]);
  const [running, setRunning] = useState(false);
  const [importing, setImporting] = useState(false);
  const [exact, setExact] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [vehicle, setVehicle] = useState<string | null>(null);
  const [plate, setPlate] = useState<string | null>(null);

  const stop = () => {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);

  /** Simulação: sobe o RPM até 8000. */
  function startSimulation() {
    if (running || importing) return;
    stop();
    setCurrent({ rpm: 0, torque: 0, power: 0 });
    setReadings([]);
    setScale([]);
    setExact(false);
    setFileName(null);
    setVehicle(null);
    setPlate(null);
    setRunning(true);

    let rpm = 0;
    timer.current = window.setInterval(() => {
      rpm = Math.min(rpm + RPM_STEP, MAX_RPM);
      const torque = 12 + (rpm / MAX_RPM) * 23;
      const reading = { rpm, torque, power: (torque * rpm) / 716.2 };
      setCurrent(reading);
      setReadings((list) => [...list, reading]);
      if (rpm >= MAX_RPM) {
        stop();
        setRunning(false);
      }
    }, 100);
  }

  /** Reproduz um arquivo exportado pelo dinamômetro e salva o resultado. */
  async function importFile(file: File) {
    setImporting(true);
    try {
      const text = decodeDynoFile(new Uint8Array(await file.arrayBuffer()));
      const data = parseDynoData(text);
      const peak = peaks(data.readings);

      stop();
      setCurrent({ rpm: 0, torque: 0, power: 0 });
      setReadings([]);
      setScale(data.readings);
      setExact(true);
      setFileName(file.name);
      setVehicle(data.vehicle);
      setPlate(data.plate);
      setRunning(true);
      toast(`Reproduzindo os dados de ${file.name}.`);

      let index = 0;
      timer.current = window.setInterval(() => {
        const reading = data.readings[index++];
        setCurrent(reading);
        setReadings((list) => [...list, reading]);
        if (index < data.readings.length) return;

        stop();
        setCurrent(peak);
        setRunning(false);
        api
          .createDynoReport({
            vehicle: data.vehicle?.trim() || undefined,
            plate: data.plate?.trim() || undefined,
            maxPower: peak.power,
            maxTorque: peak.torque,
            peakRpm: peak.rpm,
            fileName: file.name,
          })
          .then(() => toast('Teste salvo no histórico com sucesso!', 'success'))
          .catch((error) =>
            toast(
              `O teste não foi salvo no histórico: ${
                error instanceof ApiError ? error.message : 'erro inesperado'
              }`,
              'error',
            ),
          );
      }, 75);
    } catch (error) {
      toast(
        error instanceof DynoFormatError
          ? `Não foi possível importar os dados: ${error.message}`
          : 'Falha ao abrir o arquivo.',
        'error',
      );
    } finally {
      setImporting(false);
    }
  }

  const fmt = (value: number) => (exact ? String(value) : value.toFixed(1));

  return (
    <div className="page">
      <div className="container">
        <PageHeader
          title="Teste de dinamômetro"
          back={{ label: 'Voltar ao painel', to: '/operador' }}
          subtitle={
            <>
              <span className="label" style={{ color: running ? 'var(--orange)' : undefined, fontSize: 13 }}>
                {running ? 'Teste em andamento' : 'Painel de teste'}
              </span>
              {(vehicle || plate) && (
                <span style={{ display: 'block', marginTop: 6, color: 'var(--paper)' }}>
                  {[vehicle, plate && `Placa: ${plate}`].filter(Boolean).join(' - ')}
                </span>
              )}
            </>
          }
        />

        <div className="metrics">
          <Metric title="RPM" value={String(current.rpm)} unit="rpm" progress={current.rpm / MAX_RPM} />
          <Metric title="Torque" value={fmt(current.torque)} unit="Kgf.m" progress={current.torque / 35} />
          <Metric
            title="Potência"
            value={fmt(current.power)}
            unit="CV"
            color="var(--orange)"
            progress={current.power / ((MAX_RPM * 35) / 716.2)}
          />
        </div>

        <div style={{ marginTop: 16 }}>
          <Panel title="Curva do dinamômetro">
            <DynoChart readings={readings} scale={scale} />
            <div className="wrap" style={{ gap: '8px 24px', marginTop: 14 }}>
              <span className="legend__item">
                <span className="legend__mark" style={{ background: 'var(--orange)' }} />
                <span className="label">Potência (CV)</span>
              </span>
              <span className="legend__item">
                <span className="legend__mark" style={{ background: 'var(--paper)' }} />
                <span className="label">Torque (Kgm)</span>
              </span>
            </div>
          </Panel>
        </div>

        <div className="dyno-actions">
          <Button
            kind="primary"
            icon={running ? 'more' : 'play'}
            style={{ fontSize: 28, letterSpacing: 4 }}
            disabled={running || importing}
            onClick={startSimulation}
          >
            {running ? 'Testando...' : 'Iniciar teste'}
          </Button>
          <Button
            kind="accent"
            icon="file"
            style={{ fontSize: 20, letterSpacing: 2 }}
            loading={importing}
            disabled={running}
            onClick={() => fileInput.current?.click()}
          >
            Importar dados do dyno
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept=".csv,.txt,text/csv,text/plain"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void importFile(file);
            }}
          />
        </div>

        {fileName && (
          <p className="muted" style={{ marginTop: 14, fontSize: 13 }}>
            Picos registrados em {fileName}
          </p>
        )}
      </div>
    </div>
  );
}

function Metric({
  title,
  value,
  unit,
  progress,
  color = 'var(--paper)',
}: {
  title: string;
  value: string;
  unit: string;
  progress: number;
  color?: string;
}) {
  const width = `${Math.min(Math.max(progress, 0), 1) * 100}%`;
  return (
    <div className="metric" style={{ '--accent': color } as CSSProperties}>
      <span className="label" style={{ fontSize: 12 }}>
        {title}
      </span>
      <div className="metric__value">
        <span className="display">{value}</span>
        <span className="label" style={{ fontSize: 12 }}>
          {unit}
        </span>
      </div>
      <div className="progress">
        <div style={{ width }} />
      </div>
    </div>
  );
}

function DynoChart({ readings, scale }: { readings: DynoReading[]; scale: DynoReading[] }) {
  const width = 1000;
  const height = 260;
  const plot = { left: 44, right: width - 8, top: 8, bottom: height - 24 };
  const plotW = plot.right - plot.left;
  const plotH = plot.bottom - plot.top;
  const xValues = scale.length ? scale : readings;

  const minRpm = xValues.length ? Math.min(...xValues.map((r) => r.rpm)) : 0;
  const maxRpm = xValues.length ? Math.max(...xValues.map((r) => r.rpm)) : 0;
  const range = Math.abs(maxRpm - minRpm) < 1 ? 1 : maxRpm - minRpm;
  const top = (values: number[]) => {
    const max = Math.max(0, ...values);
    return max > 0 ? max * 1.05 : 1;
  };
  const powerMax = top(xValues.map((r) => r.power));
  const torqueMax = top(xValues.map((r) => r.torque));
  const clamp = (v: number) => Math.min(Math.max(v, 0), 1);

  const series = (pick: (r: DynoReading) => number, max: number) =>
    readings.map((r) => ({
      x: plot.left + plotW * clamp((r.rpm - minRpm) / range),
      y: plot.bottom - plotH * clamp(pick(r) / max),
    }));

  const lines = [
    { points: series((r) => r.power, powerMax), color: 'var(--orange)' },
    { points: series((r) => r.torque, torqueMax), color: 'var(--paper)' },
  ];

  return (
    <svg className="chart-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Curva de potência e torque">
      {[0, 1, 2, 3, 4].map((d) => {
        const y = plot.top + (plotH * d) / 4;
        const x = plot.left + (plotW * d) / 4;
        return (
          <g key={d}>
            <line x1={plot.left} x2={plot.right} y1={y} y2={y} stroke={d === 4 ? 'rgb(140 140 134 / 50%)' : 'var(--line)'} />
            <line x1={x} x2={x} y1={plot.top} y2={plot.bottom} stroke={d === 0 ? 'rgb(140 140 134 / 50%)' : 'var(--line)'} />
            {xValues.length > 0 && (
              <text x={x} y={plot.bottom + 17} textAnchor="middle" fontSize="10" fill="var(--muted)">
                {Math.round(minRpm + (range * d) / 4)}
              </text>
            )}
          </g>
        );
      })}
      {readings.length === 0 ? (
        <text x={plot.left + plotW / 2} y={plot.top + plotH / 2} textAnchor="middle" fontSize="12" fill="var(--muted)">
          Aguardando dados do dinamômetro
        </text>
      ) : (
        lines.map((line, i) => {
          const last = line.points[line.points.length - 1];
          return (
            <g key={i}>
              <polyline
                points={line.points.map((p) => `${p.x},${p.y}`).join(' ')}
                fill="none"
                stroke={line.color}
                strokeWidth="3"
                strokeLinejoin="miter"
              />
              <rect x={last.x - 4.5} y={last.y - 4.5} width="9" height="9" fill={line.color} />
            </g>
          );
        })
      )}
    </svg>
  );
}
