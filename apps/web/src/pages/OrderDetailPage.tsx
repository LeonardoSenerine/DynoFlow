import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useParams } from 'react-router';
import { api, ApiError } from '../lib/api';
import { formatDateTime, formatMoney, parseDecimal } from '../lib/format';
import type { Order } from '../lib/types';
import { useResource } from '../lib/useResource';
import { Button, IconButton } from '../ui/Button';
import { useToast } from '../ui/Toast';
import {
  colors,
  Info,
  Message,
  PageHeader,
  PageSpinner,
  Panel,
  StatusTag,
  TextField,
  When,
} from '../ui/ui';
import { orderStatusColor } from './OperatorHomePage';

interface PieceRow {
  key: number;
  descricao: string;
  quantidade: string;
  valorUnitario: string;
}

const parseQuantity = (v: string) => {
  const n = parseDecimal(v);
  return n !== null && n > 0 ? n : null;
};
const parseAmount = (v: string) => {
  const n = parseDecimal(v);
  return n !== null && n >= 0 ? n : null;
};
const subtotal = (p: PieceRow) => {
  const q = parseQuantity(p.quantidade);
  const u = parseAmount(p.valorUnitario);
  return q === null || u === null ? null : q * u;
};

export function OrderDetailPage() {
  const { id = '' } = useParams();
  const { data: order, error, loading } = useResource(() => api.order(id), [id]);

  return (
    <div className="page">
      <div className="container">
        <PageHeader
          title="Detalhe da ordem"
          subtitle="Dados do serviço e orçamento"
          back={{ label: 'Voltar para ordens', to: '/operador' }}
        />
        {loading && !order ? (
          <PageSpinner />
        ) : error || !order ? (
          <Message
            icon="error"
            color={colors.error}
            title="Não foi possível carregar"
            detail={error ?? 'Ordem não encontrada.'}
          />
        ) : (
          <div className="detail-layout">
            <InfoPanel order={order} />
            <BudgetPanel order={order} />
          </div>
        )}
      </div>
    </div>
  );
}

function InfoPanel({ order }: { order: Order }) {
  const color = orderStatusColor(order.status);
  return (
    <Panel title="Ordem de serviço" trailing={<StatusTag label={order.status} color={color} />}>
      <h2 className="card__title" style={{ fontSize: 40, marginBottom: 24 }}>
        {order.nomeCliente}
      </h2>
      <div className="detail-row">
        <Info label="Modelo" value={order.modeloCarro || '-'} />
      </div>
      <div className="detail-row">
        <Info label="Placa" value={order.placa || '-'} plate />
      </div>
      <div className="detail-row">
        <Info label="Combustível" value={order.tipoCombustivel || '-'} />
      </div>
      <div className="detail-row">
        <Info label="Serviço" value={order.servicoExecutar || '-'} />
      </div>
      <div className="detail-row info">
        <span className="label">Agendamento</span>
        <When>{formatDateTime(order.dataAgendamento) ?? 'Data não informada'}</When>
      </div>
    </Panel>
  );
}

function BudgetPanel({ order }: { order: Order }) {
  const toast = useToast();
  const nextKey = useRef(1);
  const makeRow = (p?: Partial<PieceRow>): PieceRow => ({
    key: nextKey.current++,
    descricao: p?.descricao ?? '',
    quantidade: p?.quantidade ?? '1',
    valorUnitario: p?.valorUnitario ?? '0',
  });

  const [pieces, setPieces] = useState<PieceRow[]>([]);
  const [labor, setLabor] = useState('0');
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setPieces(
      order.pecasUtilizadas.map((p) =>
        makeRow({
          descricao: p.descricao,
          quantidade: String(p.quantidade),
          valorUnitario: String(p.valorUnitario),
        }),
      ),
    );
    setLabor(String(order.valorMaoDeObra ?? 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order.id]);

  const partsTotal = useMemo(() => {
    let total = 0;
    for (const piece of pieces) {
      const value = subtotal(piece);
      if (value === null) return null;
      total += value;
    }
    return Number.isFinite(total) ? total : null;
  }, [pieces]);

  const laborValue = parseAmount(labor);
  const total =
    partsTotal === null || laborValue === null ? null : partsTotal + laborValue;

  function update(key: number, patch: Partial<PieceRow>) {
    setPieces((current) => current.map((p) => (p.key === key ? { ...p, ...patch } : p)));
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSubmitted(true);

    const valid =
      laborValue !== null &&
      pieces.every(
        (p) =>
          p.descricao.trim() &&
          parseQuantity(p.quantidade) !== null &&
          parseAmount(p.valorUnitario) !== null,
      );
    if (!valid || total === null || !Number.isFinite(total)) {
      toast('Confira os valores do orçamento antes de salvar.', 'error');
      return;
    }

    setSaving(true);
    try {
      await api.saveBudget(order.id, {
        valorMaoDeObra: laborValue,
        pecasUtilizadas: pieces.map((p) => ({
          descricao: p.descricao.trim(),
          quantidade: parseQuantity(p.quantidade)!,
          valorUnitario: parseAmount(p.valorUnitario)!,
        })),
      });
      toast('Orçamento salvo com sucesso.', 'success');
    } catch (error) {
      toast(
        `Não foi possível salvar o orçamento: ${
          error instanceof ApiError ? error.message : 'erro inesperado'
        }`,
        'error',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Panel title="Orçamento do serviço">
      <form onSubmit={save} noValidate>
        <div className="wrap" style={{ justifyContent: 'space-between', gap: 12 }}>
          <h3 className="piece__title">PEÇAS UTILIZADAS</h3>
          <Button
            kind="accent"
            icon="add"
            disabled={saving}
            onClick={() => setPieces((current) => [...current, makeRow()])}
          >
            Adicionar peça
          </Button>
        </div>

        <div style={{ marginTop: 14 }}>
          {pieces.length === 0 ? (
            <p className="empty-box">Nenhuma peça adicionada.</p>
          ) : (
            pieces.map((piece, index) => {
              const value = subtotal(piece);
              return (
                <div className="piece" key={piece.key}>
                  <div className="piece__head">
                    <span className="piece__title">
                      PEÇA {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="piece__subtotal">
                      SUBTOTAL {value === null ? '—' : formatMoney(value)}
                    </span>
                    <IconButton
                      icon="trash"
                      kind="danger"
                      label="Remover peça"
                      disabled={saving}
                      onClick={() =>
                        setPieces((current) => current.filter((p) => p.key !== piece.key))
                      }
                    />
                  </div>
                  <TextField
                    label="Descrição / nome da peça"
                    value={piece.descricao}
                    onChange={(e) => update(piece.key, { descricao: e.target.value })}
                    error={
                      submitted && !piece.descricao.trim()
                        ? 'Informe a descrição da peça.'
                        : null
                    }
                  />
                  <div className="grid-2" style={{ marginTop: 14 }}>
                    <TextField
                      label="Quantidade"
                      inputMode="decimal"
                      value={piece.quantidade}
                      onChange={(e) => update(piece.key, { quantidade: e.target.value })}
                      error={
                        submitted && parseQuantity(piece.quantidade) === null
                          ? 'Informe uma quantidade positiva.'
                          : null
                      }
                    />
                    <TextField
                      label="Preço unitário"
                      inputMode="decimal"
                      suffix="R$"
                      value={piece.valorUnitario}
                      onChange={(e) => update(piece.key, { valorUnitario: e.target.value })}
                      error={
                        submitted && parseAmount(piece.valorUnitario) === null
                          ? 'Informe um valor numérico não negativo.'
                          : null
                      }
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="grid-2" style={{ marginTop: 24, alignItems: 'end' }}>
          <div className="amount-box">
            <span className="label" style={{ flex: 1 }}>
              Valor das peças
            </span>
            <span className="display">
              {partsTotal === null ? '—' : formatMoney(partsTotal)}
            </span>
          </div>
          <TextField
            label="Valor da mão de obra"
            inputMode="decimal"
            suffix="R$"
            value={labor}
            onChange={(e) => setLabor(e.target.value)}
            error={
              submitted && laborValue === null
                ? 'Informe um valor numérico não negativo.'
                : null
            }
          />
        </div>

        <div className="total-box">
          <span className="label" style={{ flex: 1, fontSize: 12 }}>
            Total do orçamento
          </span>
          <span className="display">{total === null ? '—' : formatMoney(total)}</span>
        </div>

        <div style={{ marginTop: 18 }}>
          <Button type="submit" kind="primary" size="xl" block loading={saving}>
            Salvar orçamento
          </Button>
        </div>
      </form>
    </Panel>
  );
}
