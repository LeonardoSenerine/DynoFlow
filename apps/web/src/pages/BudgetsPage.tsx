import { useState } from 'react';
import { api, ApiError } from '../lib/api';
import { formatMoney } from '../lib/format';
import { budgetStatus } from '../lib/status';
import type { Budget } from '../lib/types';
import { useResource } from '../lib/useResource';
import { Button } from '../ui/Button';
import { useToast } from '../ui/Toast';
import { colors, Info, Message, PageHeader, Skeleton, StatusTag } from '../ui/ui';

export function BudgetsPage() {
  const toast = useToast();
  const { data: budgets, setData, error, loading, reload } = useResource(
    () => api.budgets(),
    [],
    'budgets',
  );
  const [sending, setSending] = useState<string | null>(null);

  const approved = budgets?.filter((b) => b.status === 'approved').length ?? 0;
  const waiting = (budgets?.length ?? 0) - approved;

  async function send(budget: Budget) {
    setSending(budget.id);
    try {
      const updated = await api.sendBudget(budget.id);
      setData((current) => current?.map((b) => (b.id === updated.id ? updated : b)) ?? null);
      toast(`Orçamento de ${budget.vehicle} enviado para o cliente aprovar.`, 'success');
    } catch (err) {
      toast(`Erro ao enviar orçamento: ${err instanceof ApiError ? err.message : 'erro inesperado'}`, 'error');
    } finally {
      setSending(null);
    }
  }

  return (
    <div className="page">
      <div className="container">
        <PageHeader
          title="Orçamentos"
          subtitle="Envie os valores para o cliente aprovar."
        />

        {budgets && budgets.length > 0 && (
          <div className="stats" style={{ marginBottom: 16 }}>
            <div className="stat">
              <span className="label">Em andamento</span>
              <span className="stat__value" style={{ color: colors.orange }}>
                {waiting}
              </span>
            </div>
            <div className="stat">
              <span className="label">Aprovados</span>
              <span className="stat__value" style={{ color: colors.green }}>
                {approved}
              </span>
            </div>
          </div>
        )}

        {loading && !budgets ? (
          <Skeleton count={2} height={180} />
        ) : error ? (
          <Message
            icon="error"
            color={colors.error}
            title="Não foi possível carregar"
            detail={error}
            action={<Button onClick={() => void reload()}>Tentar de novo</Button>}
          />
        ) : !budgets?.length ? (
          <Message icon="quote" title="Nenhum orçamento" detail="Os orçamentos criados aparecem aqui." />
        ) : (
          <div className="cards-2">
            {budgets.map((budget) => {
              const status = budgetStatus[budget.status];
              return (
                <article key={budget.id} className="card" aria-label={`Orçamento de ${budget.client}`}>
                  <div className="card__head">
                    <h2 className="card__title">{budget.client}</h2>
                    <StatusTag label={status.label} color={status.color} />
                  </div>
                  <div className="info-grid">
                    <Info label="Veículo" value={budget.vehicle} />
                    <Info label="Serviço" value={budget.service} />
                  </div>
                  <hr className="divider" />
                  <div className="row" style={{ justifyContent: 'space-between', gap: 12 }}>
                    <div>
                      <span className="label">Mão de obra</span>
                      <div className="money">{formatMoney(budget.labor)}</div>
                    </div>
                    {budget.status === 'awaitingValues' && (
                      <Button
                        kind="primary"
                        icon="send"
                        loading={sending === budget.id}
                        onClick={() => void send(budget)}
                      >
                        Enviar ao cliente
                      </Button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
