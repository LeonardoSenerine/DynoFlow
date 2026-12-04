import { useState, type CSSProperties } from 'react';
import { api, ApiError } from '../lib/api';
import { formatMoney } from '../lib/format';
import type { Budget, BudgetStatus } from '../lib/types';
import { useResource } from '../lib/useResource';
import { Button } from '../ui/Button';
import { useToast } from '../ui/Toast';
import { colors, Info, Message, PageHeader, PageSpinner, StatusTag } from '../ui/ui';

const statusInfo: Record<BudgetStatus, { text: string; color: string }> = {
  approved: { text: 'Aprovado', color: colors.green },
  waitingClient: { text: 'Aguardando cliente', color: colors.orange },
  awaitingValues: { text: 'Aguardando valores', color: colors.muted },
};

export function BudgetsPage() {
  const toast = useToast();
  const { data: budgets, setData, error, loading } = useResource(() => api.budgets(), []);
  const [sending, setSending] = useState<string | null>(null);

  const approved = budgets?.filter((b) => b.status === 'approved').length ?? 0;
  const waiting = (budgets?.length ?? 0) - approved;

  async function send(budget: Budget) {
    setSending(budget.id);
    try {
      const updated = await api.sendBudget(budget.id);
      setData((current) => current?.map((b) => (b.id === updated.id ? updated : b)) ?? null);
      toast(`Orçamento de ${budget.vehicle} enviado para aprovação do cliente.`, 'success');
    } catch (err) {
      toast(
        `Erro ao atualizar orçamento: ${err instanceof ApiError ? err.message : 'erro inesperado'}`,
        'error',
      );
    } finally {
      setSending(null);
    }
  }

  return (
    <div className="page">
      <div className="container">
        <PageHeader
          title="Orçamentos"
          subtitle="Envie os valores para aprovação do cliente"
          back={{ label: 'Voltar ao painel', to: '/admin' }}
          actions={
            <>
              <Counter label="Aguardando" value={waiting} color={colors.orange} />
              <Counter label="Aprovados" value={approved} color={colors.green} />
            </>
          }
        />

        {loading && !budgets ? (
          <PageSpinner />
        ) : error ? (
          <Message icon="quote" color={colors.error} title="Não foi possível carregar" detail={error} />
        ) : !budgets?.length ? (
          <Message icon="quote" title="Nenhum orçamento" detail="Nenhum orçamento encontrado." />
        ) : (
          <div className="cards-2">
            {budgets.map((budget) => {
              const info = statusInfo[budget.status];
              return (
                <article key={budget.id} className="card" style={{ '--accent': info.color } as CSSProperties}>
                  <div className="card__head" style={{ flexWrap: 'wrap' }}>
                    <h2 className="card__title" style={{ fontSize: 32 }}>
                      {budget.client}
                    </h2>
                    <StatusTag label={info.text} color={info.color} />
                  </div>
                  <div className="stack" style={{ gap: 16, marginTop: 20 }}>
                    <Info label="Veículo" value={budget.vehicle} />
                    <Info label="Serviço" value={budget.service} />
                  </div>
                  <hr className="divider" />
                  <div className="row">
                    <span className="label" style={{ flex: 1, fontSize: 12 }}>
                      Mão de obra
                    </span>
                    <span className="display" style={{ fontSize: 34, color: 'var(--green)' }}>
                      {formatMoney(budget.labor)}
                    </span>
                  </div>
                  {budget.status === 'awaitingValues' && (
                    <div style={{ marginTop: 18 }}>
                      <Button
                        kind="primary"
                        icon="send"
                        block
                        style={{ height: 52, fontSize: 20, letterSpacing: 2 }}
                        loading={sending === budget.id}
                        onClick={() => void send(budget)}
                      >
                        Enviar para aprovação
                      </Button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function Counter({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="counter" style={{ '--accent': color } as CSSProperties}>
      <span className="display">{value}</span>
      <span className="label">{label}</span>
    </div>
  );
}
