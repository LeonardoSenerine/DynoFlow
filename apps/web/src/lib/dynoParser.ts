// Leitura dos arquivos exportados pelo dinamômetro (CSV/TXT MotorArt).
// Portado da versão Flutter sem mudar as regras.

export interface DynoReading {
  rpm: number;
  torque: number;
  power: number;
}

export interface DynoImport {
  readings: DynoReading[];
  vehicle: string | null;
  plate: string | null;
}

export class DynoFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DynoFormatError';
  }
}

/** Decodifica como UTF-8; se não for UTF-8 válido, usa Latin-1. */
export function decodeDynoFile(bytes: Uint8Array): string {
  if (bytes.length === 0) {
    throw new DynoFormatError('O arquivo está vazio ou não pôde ser lido.');
  }
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    text = new TextDecoder('latin1').decode(bytes);
  }
  return text.replace(/^﻿/, '');
}

export function parseDynoData(content: string): DynoImport {
  const readings: DynoReading[] = [];
  const lines = content.replace(/^﻿/, '').split(/\r\n?|\n/);
  let vehicle: string | null = null;
  let plate: string | null = null;
  let rpmColumn = 1;
  let torqueColumn = 2;
  let powerColumn = 5;

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    const line = lines[lineIndex].trim();
    if (!line || line.startsWith('#')) continue;

    const vehicleLine = /^marca(?:\s*[:=]\s*|\s+)(.+?)\s*$/i.exec(line);
    const plateLine = /^placa(?:\s*[:=]\s*|\s+)([A-Za-z0-9-]+)\s*$/i.exec(line);
    if (vehicleLine) vehicle ??= vehicleLine[1]?.trim() || null;
    if (plateLine) plate ??= plateLine[1]?.trim() || null;

    const header = parseVehicleHeader(line);
    vehicle ??= header.vehicle;
    plate ??= header.plate;

    const fields = splitRow(line);
    const normalized = fields.map(normalizeHeaderField);
    const detectedRpm = findColumn(normalized, ['RPM']);
    const detectedTorque = findColumn(normalized, ['TORR', 'TORQUE']);
    const detectedPower = findColumn(normalized, ['POTC', 'POWER']);
    if (detectedRpm !== null && detectedTorque !== null && detectedPower !== null) {
      rpmColumn = detectedRpm;
      torqueColumn = detectedTorque;
      powerColumn = detectedPower;
      continue;
    }

    if (fields.length <= Math.max(rpmColumn, torqueColumn, powerColumn)) continue;

    const rpm = tryParseNumber(fields[rpmColumn]);
    const torque = tryParseNumber(fields[torqueColumn]);
    const power = tryParseNumber(fields[powerColumn]);
    if (rpm === null || torque === null || power === null) continue;
    if (rpm < 0 || torque < 0 || power < 0) {
      throw new DynoFormatError(`Valores negativos na linha ${lineIndex + 1}.`);
    }

    readings.push({ rpm: Math.round(rpm), torque, power });
  }

  if (readings.length === 0) {
    throw new DynoFormatError(
      'Nenhuma linha válida com RPM, TOR R e POT C foi encontrada.',
    );
  }
  return { readings, vehicle, plate };
}

function parseVehicleHeader(line: string): {
  vehicle: string | null;
  plate: string | null;
} {
  const plateMatch = /\bplaca\s*[:=]\s*([A-Za-z0-9-]+)/i.exec(line);
  const labeledVehicle =
    /\b(?:marca|ve[ií]culo)\s*(?:[:=]\s*|\s+)(.+?)(?=\s*[,;\t|]\s*|\s+-\s*placa\b|$)/i.exec(
      line,
    );
  const vehicleBeforePlate = /^\s*(.+?)\s*[-|]\s*placa\s*[:=]/i.exec(line);

  const raw = labeledVehicle?.[1] ?? vehicleBeforePlate?.[1];
  const parsed = raw
    ?.replace(/^(?:marca|ve[ií]culo)\s*[:=]?\s*/i, '')
    .replace(/\s*[-|]\s*placa.*$/i, '')
    .trim();

  return {
    vehicle: parsed ? parsed : null,
    plate: plateMatch?.[1]?.trim() ?? null,
  };
}

function splitRow(line: string): string[] {
  for (const delimiter of ['\t', ';', ',']) {
    const fields = splitDelimited(line, delimiter);
    if (fields.length > 1) return fields;
  }
  return line.split(/\s+/);
}

function splitDelimited(line: string, delimiter: string): string[] {
  const fields: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        field += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      fields.push(field.trim());
      field = '';
    } else {
      field += ch;
    }
  }

  if (inQuotes) throw new DynoFormatError('Há aspas sem fechamento no arquivo.');
  fields.push(field.trim());
  return fields;
}

function normalizeHeaderField(field: string): string {
  return field.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function findColumn(fields: string[], labels: string[]): number | null {
  const index = fields.findIndex((field) =>
    labels.some((label) => field.includes(label)),
  );
  return index === -1 ? null : index;
}

export function tryParseNumber(value: string | undefined): number | null {
  let normalized = (value ?? '').trim().replace(/[^0-9,.\-+]/g, '');
  if (!normalized) return null;

  if (normalized.includes(',') && normalized.includes('.')) {
    normalized =
      normalized.lastIndexOf(',') > normalized.lastIndexOf('.')
        ? normalized.replace(/\./g, '').replace(',', '.')
        : normalized.replace(/,/g, '');
  } else {
    normalized = normalized.replace(/,/g, '.');
  }

  const number = Number(normalized);
  return Number.isFinite(number) ? number : null;
}

export function peaks(readings: DynoReading[]) {
  return readings.reduce(
    (acc, r) => ({
      rpm: Math.max(acc.rpm, r.rpm),
      torque: Math.max(acc.torque, r.torque),
      power: Math.max(acc.power, r.power),
    }),
    { rpm: 0, torque: 0, power: 0 },
  );
}
