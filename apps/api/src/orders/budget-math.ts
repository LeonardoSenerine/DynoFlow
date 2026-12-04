export interface PieceInput {
  descricao: string;
  quantidade: number;
  valorUnitario: number;
}

/** Arredonda para centavos, evitando 0.1 + 0.2 = 0.30000000000000004. */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function pieceSubtotal(piece: PieceInput): number {
  return roundMoney(piece.quantidade * piece.valorUnitario);
}

/**
 * Calcula o valor das peças e o total no servidor: o cliente não decide o
 * valor final. Lança erro se algum número sair do limite.
 */
export function computeBudget(pieces: PieceInput[], labor: number) {
  let parts = 0;
  for (const piece of pieces) {
    parts += pieceSubtotal(piece);
  }
  parts = roundMoney(parts);
  const total = roundMoney(parts + roundMoney(labor));
  if (!Number.isFinite(parts) || !Number.isFinite(total)) {
    throw new RangeError('A soma dos valores está fora do limite.');
  }
  return { valorPecas: parts, valorMaoDeObra: roundMoney(labor), total };
}
