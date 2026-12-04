import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useParams } from 'react-router';
import { api, ApiError } from '../lib/api';
import { formatDateTime, formatMoney, parseDecimal } from '../lib/format';
import { orderStatus } from '../lib/status';
import type { Order } from '../lib/types';
import { useResource } from '../lib/useResource';
import { Button, IconButton } from '../ui/Button';
import { useToast } from '../ui/Toast';
import {
  colors,
  focusFirstError,
  Message,
  PageHeader,
  Panel,
  Skeleton,
  StatusTag,
  TextField,
} from '../ui/ui';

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
  const { data: order, error, loading } = useResource(() => api.order(id), [id], `order:${id}`);

  return (
    <div className="page">
      <div className="container">
        <PageHeader
          title={order ? order.nomeCliente : 'Detalhe da ordem'}
          subtitle={order ? `${order.modeloCarro} · ${order.placa}` : undefined}
          back={{ label: 'Agendamentos', to: '/operador' }}
        />
        {loading && !order ? (
          <Skeleton count={2} height={260} />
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
  const status = orderStatus[order.status];
  return (
    <Panel title="Ordem de serviço" trailing={<StatusTag label={status.label} color={status.color} />}>
      <dl className="dl">
        <dt>Cliente</dt>
        <dd>{order.nomeCliente}</dd>
        <dt>Modelo</dt>
        <dd>{order.modeloCarro || '-'}</dd>
        <dt>Placa</dt>
        <dd>
          <span className="plate">{order.placa || '-'}</span>
        </dd>
        <dt>Combustível</dt>
        <dd>{order.tipoCombustivel || '-'}</dd>
        <dt>Serviço</dt>
        <dd>{order.servicoExecutar || '-'}</dd>
        <dt>Agendamento</dt>
        <dd className="num">{formatDateTime(order.dataAgendamento)?.replace('  •  ', ' às ') ?? 'Não informado'}</dd>
      </dl>
    </Panel>
  );
}

function BudgetPanel({ order }: { order: Order }) {
  const toast = useToast();
  const formRef = useRef<HTMLFormElement>(null);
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
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setPieces(
      order.pecasUtilizadas.map((p) =>
        makeRow({
          descricao: p.descricao,
          quantidade: String(p.quantidade).replace('.', ','),
          valorUnitario: String(p.valorUnitario).replace('.', ','),
        }),
      ),
    );
    setLabor(String(order.valorMaoDeObra ?? 0).replace('.', ','));
    setDirty(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order.id]);

  // Avisa antes de sair da página com alterações não salvas.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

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
  const total = partsTotal === null || laborValue === null ? null : partsTotal + laborValue;

  function update(key: number, patch: Partial<PieceRow>) {
    setDirty(true);
    setPieces((current) => current.map((p) => (p.key === key ? { ...p, ...patch } : p)));
  }

  function addPiece() {
    setDirty(true);
    setPieces((current) => [...current, makeRow()]);
    // Leva o foco para a descrição da peça nova.
    requestAnimationFrame(() => {
      const inputs = formRef.current?.querySelectorAll<HTMLInputElement>('.piece input');
      inputs?.[inputs.length - 3]?.focus();
    });
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSubmitted(true);

    const valid =
      laborValue !== null &&
      pieces.every(
        (p) => p.descricao.trim() && parseQuantity(p.quantidade) !== null && parseAmount(p.valorUnitario) !== null,
      );
    if (!valid || total === null || !Number.isFinite(total)) {
      toast('Confira os campos marcados antes de salvar.', 'error');
      focusFirstError(formRef.current ?? document);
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
      setDirty(false);
      toast('Orçamento salvo.', 'success');
    } catch (error) {
      toast(
        `Não foi possível salvar o orçamento: ${error instanceof ApiError ? error.message : 'erro inesperado'}`,
        'error',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Panel title="Orçamento" subtitle="Peças e mão de obra. O total é conferido pelo servidor ao salvar.">
      <form ref={formRef} onSubmit={save} noValidate>
        <div className="row" style={{ justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
          <h3 className="section-title">
            Peças <span className="muted">({pieces.length})</span>
          </h3>
          <Button kind="accent" icon="add" disabled={saving} onClick={addPiece}>
            Adicionar peça
          </Button>
        </div>

        {pieces.length === 0 ? (
          <p className="empty-box">Nenhuma peça. Use “Adicionar peça” ou salve só a mão de obra.</p>
        ) : (
          pieces.map((piece, index) => {
            const value = subtotal(piece);
            return (
              <fieldset className="piece" key={piece.key} style={{ margin: 0 }}>
                <legend className="visually-hidden">Peça {index + 1}</legend>
                <div className="piece__head">
                  <span className="piece__title" aria-hidden="true">
                    Peça {index + 1}
                  </span>
                  <span className="piece__subtotal">{value === null ? '—' : formatMoney(value)}</span>
                  <IconButton
                    icon="trash"
                    kind="danger"
                    label={`Remover peça ${index + 1}`}
                    disabled={saving}
                    onClick={() => {
                      setDirty(true);
                      setPieces((current) => current.filter((p) => p.key !== piece.key));
                    }}
                  />
                </div>
                <TextField
                  label="Descrição"
                  value={piece.descricao}
                  onChange={(e) => update(piece.key, { descricao: e.target.value })}
                  error={submitted && !piece.descricao.trim() ? 'Informe a descrição da peça.' : null}
                />
                <div className="grid-2" style={{ marginTop: 12 }}>
                  <TextField
                    label="Quantidade"
                    inputMode="decimal"
                    value={piece.quantidade}
                    onChange={(e) => update(piece.key, { quantidade: e.target.value })}
                    error={submitted && parseQuantity(piece.quantidade) === null ? 'Quantidade maior que zero.' : null}
                  />
                  <TextField
                    label="Preço unitário"
                    inputMode="decimal"
                    suffix="R$"
                    value={piece.valorUnitario}
                    onChange={(e) => update(piece.key, { valorUnitario: e.target.value })}
                    error={submitted && parseAmount(piece.valorUnitario) === null ? 'Valor inválido.' : null}
                  />
                </div>
              </fieldset>
            );
          })
        )}

        <div style={{ marginTop: 18 }}>
          <TextField
            label="Mão de obra"
            inputMode="decimal"
            suffix="R$"
            value={labor}
            onChange={(e) => {
              setDirty(true);
              setLabor(e.target.value);
            }}
            error={submitted && laborValue === null ? 'Informe um valor maior ou igual a zero.' : null}
          />
        </div>

        <div className="summary" aria-live="polite">
          <div className="summary__row">
            <span className="muted">Peças</span>
            <span>{partsTotal === null ? '—' : formatMoney(partsTotal)}</span>
          </div>
          <div className="summary__row">
            <span className="muted">Mão de obra</span>
            <span>{laborValue === null ? '—' : formatMoney(laborValue)}</span>
          </div>
          <div className="summary__row summary__row--total">
            <span style={{ fontWeight: 600 }}>Total</span>
            <span className="display">{total === null ? '—' : formatMoney(total)}</span>
          </div>
        </div>

        <div className="row" style={{ gap: 12, marginTop: 16 }}>
          <Button type="submit" kind="primary" size="lg" loading={saving} style={{ flex: 1 }}>
            Salvar orçamento
          </Button>
          {dirty && !saving && <span className="muted">Alterações não salvas</span>}
        </div>
      </form>
    </Panel>
  );
}
