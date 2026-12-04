import { describe, expect, it } from 'vitest';
import { formatMoney, isValidPlate, normalizePlate, parseDecimal } from './format';

describe('format', () => {
  it('formata reais', () => {
    expect(formatMoney(1234.5)).toBe('R$ 1.234,50');
  });

  it('lê decimais brasileiros', () => {
    expect(parseDecimal('1.234,56')).toBe(1234.56);
    expect(parseDecimal('55.5')).toBe(55.5);
    expect(parseDecimal('')).toBeNull();
    expect(parseDecimal('abc')).toBeNull();
  });

  it('valida placas antigas e Mercosul', () => {
    expect(normalizePlate('abc-1d23')).toBe('ABC1D23');
    expect(isValidPlate('ABC1234')).toBe(true);
    expect(isValidPlate('abc1d23')).toBe(true);
    expect(isValidPlate('AB12345')).toBe(false);
  });
});
