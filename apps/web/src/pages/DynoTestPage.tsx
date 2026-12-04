import { memo, useEffect, useRef, useState, type CSSProperties } from 'react';
import { api, ApiError } from '../lib/api';
import { decodeDynoFile, DynoFormatError, parseDynoData, peaks, type DynoReading } from '../lib/dynoParser';
import { Button } from '../ui/Button';
import { useToast } from '../ui/Toast';
import { PageHeader, Panel } from '../ui/ui';

const MAX_RPM = 8000;
const RPM_STEP = 220;
const ZERO: DynoReading = { rpm: 0, torque: 0, power: 0 };

export function DynoTestPage() {
  const toast = useToast();
  const timer = useRef<number | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const [current, setCurrent] = useState<DynoReading>(ZERO);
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

  function reset() {
    stop();
    setCurrent(ZERO);
    setReadings([]);
  }

  /** Simulação: sobe o RPM até 8000. */
  function startSimulation() {
    if (running || importing) return;
    reset();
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

      reset();
      setScale(data.readings);
      setExact(true);
      setFileName(file.name);
      setVehicle(data.vehicle);
      setPlate(data.plate);
      setRunning(true);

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
          .then(() => toast('Teste salvo no histórico.', 'success'))
          .catch((error) =>
            toast(
              `O teste não foi salvo no histórico: ${error instanceof ApiError ? error.message : 'erro inesperado'}`,
              'error',
            ),
          );
      }, 75);
    } catch (error) {
      toast(
        error instanceof DynoFormatError
          ? `Não foi possível importar: ${error.message}`
          : 'Falha ao abrir o arquivo.',
        'error',
      );
    } finally {
      setImporting(false);
    }
  }

  const fmt = (value: number) => (exact ? value.toLocaleString('pt-BR') : value.toFixed(1).replace('.', ','));
  const finished = !running && readings.length > 0;

  return (
    <div className="page">
      <div className="container">
        <PageHeader
          title="Teste de dinamômetro"
          subtitle={
            vehicle || plate
              ? [vehicle, plate && `placa ${plate}`].filter(Boolean).join(' · ')
              : 'Simule uma puxada ou importe o arquivo exportado pelo dinamômetro (CSV ou TXT).'
          }
          actions={
            running ? (
              <span className="live" role="status">
                Teste em andamento
              </span>
            ) : finished ? (
              <span className="muted" role="status">
                {fileName ? `Picos de ${fileName}` : 'Simulação concluída'}
              </span>
            ) : null
          }
        />

        <div className="metrics">
          <Metric title="Rotação" value={current.rpm.toLocaleString('pt-BR')} unit="rpm" progress={current.rpm / MAX_RPM} />
          <Metric title="Torque" value={fmt(current.torque)} unit="kgfm" progress={current.torque / 35} />
          <Metric
            title="Potência"
            value={fmt(current.power)}
            unit="cv"
            tone="var(--orange)"
            progress={current.power / ((MAX_RPM * 35) / 716.2)}
          />
        </div>

        <div style={{ marginTop: 12 }}>
          <Panel
            title="Curva"
            trailing={
              <div className="legend" style={{ marginTop: 0 }}>
                <span className="legend__item">
                  <span className="legend__mark" style={{ background: 'var(--orange)' }} />
                  Potência
                </span>
                <span className="legend__item">
                  <span className="legend__mark" style={{ background: 'var(--text)' }} />
                  Torque
                </span>
              </div>
            }
          >
            <DynoChart readings={readings} scale={scale} />
          </Panel>
        </div>

        <div className="dyno-actions">
          <Button
            kind="primary"
            icon={running ? 'more' : 'play'}
            disabled={running || importing}
            onClick={startSimulation}
          >
            {running ? 'Testando…' : finished ? 'Simular de novo' : 'Simular puxada'}
          </Button>
          <Button
            kind="accent"
            icon="file"
            loading={importing}
            disabled={running}
            onClick={() => fileInput.current?.click()}
          >
            Importar arquivo do dyno
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept=".csv,.txt,text/csv,text/plain"
            hidden
            aria-label="Arquivo do dinamômetro"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void importFile(file);
            }}
          />
        </div>
      </div>
    </div>
  );
}

function Metric({
  title,
  value,
  unit,
  progress,
  tone = 'var(--text)',
}: {
  title: string;
  value: string;
  unit: string;
  progress: number;
  tone?: string;
}) {
  const pct = Math.min(Math.max(progress, 0), 1) * 100;
  return (
    <div className="metric" style={{ '--tone': tone } as CSSProperties}>
      <span className="label">{title}</span>
      <div className="metric__value">
        <span className="display">{value}</span>
        <span className="muted">{unit}</span>
      </div>
      <div className="bar" aria-hidden="true">
        <span style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

const DynoChart = memo(function DynoChart({ readings, scale }: { readings: DynoReading[]; scale: DynoReading[] }) {
  const width = 1000;
  const height = 280;
  const plot = { left: 44, right: width - 8, top: 8, bottom: height - 26 };
  const plotW = plot.right - plot.left;
  const plotH = plot.bottom - plot.top;
  const xValues = scale.length ? scale : readings;

  let minRpm = Infinity;
  let maxRpm = 0;
  let powerMax = 0;
  let torqueMax = 0;
  for (const r of xValues) {
    if (r.rpm < minRpm) minRpm = r.rpm;
    if (r.rpm > maxRpm) maxRpm = r.rpm;
    if (r.power > powerMax) powerMax = r.power;
    if (r.torque > torqueMax) torqueMax = r.torque;
  }
  if (!Number.isFinite(minRpm)) minRpm = 0;
  const range = Math.abs(maxRpm - minRpm) < 1 ? 1 : maxRpm - minRpm;
  powerMax = powerMax > 0 ? powerMax * 1.05 : 1;
  torqueMax = torqueMax > 0 ? torqueMax * 1.05 : 1;
  const clamp = (v: number) => Math.min(Math.max(v, 0), 1);

  const series = (pick: (r: DynoReading) => number, max: number) =>
    readings.map((r) => ({
      x: plot.left + plotW * clamp((r.rpm - minRpm) / range),
      y: plot.bottom - plotH * clamp(pick(r) / max),
    }));

  const lines = [
    { points: series((r) => r.power, powerMax), color: 'var(--orange)' },
    { points: series((r) => r.torque, torqueMax), color: 'var(--text)' },
  ];
  const last = readings[readings.length - 1];

  return (
    <svg
      className="chart-svg"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={
        last
          ? `Curva de potência e torque até ${last.rpm} rpm. Potência atual ${last.power.toFixed(1)} cv, torque ${last.torque.toFixed(1)} kgfm.`
          : 'Gráfico vazio, aguardando dados do dinamômetro.'
      }
    >
      {[0, 1, 2, 3, 4].map((d) => {
        const y = plot.top + (plotH * d) / 4;
        const x = plot.left + (plotW * d) / 4;
        return (
          <g key={d}>
            <line x1={plot.left} x2={plot.right} y1={y} y2={y} stroke="var(--line)" />
            {xValues.length > 0 && (
              <text x={x} y={plot.bottom + 19} textAnchor="middle" fontSize="12" fill="var(--text-3)">
                {Math.round(minRpm + (range * d) / 4)}
              </text>
            )}
          </g>
        );
      })}
      {readings.length === 0 ? (
        <text x={plot.left + plotW / 2} y={plot.top + plotH / 2} textAnchor="middle" fontSize="14" fill="var(--text-3)">
          Aguardando dados
        </text>
      ) : (
        lines.map((line, i) => {
          const end = line.points[line.points.length - 1];
          return (
            <g key={i}>
              <polyline
                points={line.points.map((p) => `${p.x},${p.y}`).join(' ')}
                fill="none"
                stroke={line.color}
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              <circle cx={end.x} cy={end.y} r="4.5" fill={line.color} />
            </g>
          );
        })
      )}
    </svg>
  );
});
