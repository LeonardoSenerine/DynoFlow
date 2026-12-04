import { describe, expect, it } from 'vitest';
import { computeBudget, pieceSubtotal, roundMoney } from './budget-math';

describe('budget-math', () => {
  it('arredonda para centavos', () => {
    expect(roundMoney(0.1 + 0.2)).toBe(0.3);
    expect(roundMoney(55.555)).toBe(55.56);
  });

  it('calcula subtotal de peça', () => {
    expect(
      pieceSubtotal({ descricao: 'Vela', quantidade: 4, valorUnitario: 55.5 }),
    ).toBe(222);
  });

  it('soma peças e mão de obra', () => {
    const result = computeBudget(
      [
        { descricao: 'Filtro', quantidade: 1, valorUnitario: 280 },
        { descricao: 'Vela', quantidade: 4, valorUnitario: 55.5 },
      ],
      450,
    );
    expect(result).toEqual({ valorPecas: 502, valorMaoDeObra: 450, total: 952 });
  });

  it('aceita orçamento sem peças', () => {
    expect(computeBudget([], 120)).toEqual({
      valorPecas: 0,
      valorMaoDeObra: 120,
      total: 120,
    });
  });

  it('recusa valores fora do limite', () => {
    expect(() =>
      computeBudget(
        [{ descricao: 'X', quantidade: 1e308, valorUnitario: 1e308 }],
        0,
      ),
    ).toThrow(RangeError);
  });
});
