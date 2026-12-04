import { describe, expect, it } from 'vitest';
import {
  decodeDynoFile,
  DynoFormatError,
  parseDynoData,
  peaks,
  tryParseNumber,
} from './dynoParser';

describe('tryParseNumber', () => {
  it('lê formatos brasileiro e americano', () => {
    expect(tryParseNumber('1.234,5')).toBe(1234.5);
    expect(tryParseNumber('1,234.5')).toBe(1234.5);
    expect(tryParseNumber('12,5')).toBe(12.5);
    expect(tryParseNumber('  7000 rpm')).toBe(7000);
    expect(tryParseNumber('abc')).toBeNull();
  });
});

describe('parseDynoData', () => {
  it('detecta colunas pelo cabeçalho e lê veículo e placa', () => {
    const csv = [
      'Marca: Golf GTI 2.0',
      'Placa: ABC1D23',
      'Tempo;RPM;TOR R;Outro;Outro2;POT C',
      '0,1;3000;25,5;x;y;110,2',
      '0,2;4000;30,1;x;y;168,7',
      '0,3;5000;28,0;x;y;196,0',
    ].join('\n');

    const result = parseDynoData(csv);
    expect(result.vehicle).toBe('Golf GTI 2.0');
    expect(result.plate).toBe('ABC1D23');
    expect(result.readings).toEqual([
      { rpm: 3000, torque: 25.5, power: 110.2 },
      { rpm: 4000, torque: 30.1, power: 168.7 },
      { rpm: 5000, torque: 28, power: 196 },
    ]);
    expect(peaks(result.readings)).toEqual({ rpm: 5000, torque: 30.1, power: 196 });
  });

  it('usa colunas padrão sem cabeçalho e ignora comentários', () => {
    const txt = ['# exportado', '1\t2500\t20\t0\t0\t70', '2\t3500\t22\t0\t0\t107'].join(
      '\r\n',
    );
    const result = parseDynoData(txt);
    expect(result.readings).toHaveLength(2);
    expect(result.readings[1]).toEqual({ rpm: 3500, torque: 22, power: 107 });
  });

  it('lê "Veículo - Placa: X" na mesma linha', () => {
    const result = parseDynoData(
      'Civic Si 1.5T - Placa: XYZ9K87\nRPM,TORQUE,POWER\n3000,20,100',
    );
    expect(result.vehicle).toBe('Civic Si 1.5T');
    expect(result.plate).toBe('XYZ9K87');
  });

  it('recusa arquivo sem leituras', () => {
    expect(() => parseDynoData('nada aqui')).toThrow(DynoFormatError);
  });

  it('recusa valores negativos', () => {
    expect(() => parseDynoData('RPM;TORR;POTC\n3000;-1;100')).toThrow(
      /negativos/,
    );
  });

  it('recusa aspas sem fechamento', () => {
    expect(() => parseDynoData('"a;b')).toThrow(/aspas/);
  });
});

describe('decodeDynoFile', () => {
  it('aceita UTF-8 com BOM', () => {
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode('RPM')]);
    expect(decodeDynoFile(bytes)).toBe('RPM');
  });

  it('cai para Latin-1 quando não é UTF-8', () => {
    expect(decodeDynoFile(new Uint8Array([0x56, 0x65, 0xed, 0x63]))).toBe('Veíc');
  });

  it('recusa arquivo vazio', () => {
    expect(() => decodeDynoFile(new Uint8Array())).toThrow(DynoFormatError);
  });
});
