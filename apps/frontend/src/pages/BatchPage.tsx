import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../components/ui/Icon';
import { StatusBadge } from '../components/ui/StatusBadge';

type BatchPhase = 'draft' | 'verifying' | 'verified' | 'approval' | 'completed';
type FilterMode = 'all' | 'eligible' | 'blocked';

type BatchItem = {
  id: string;
  operation: string;
  asset: string;
  amount: number;
  recipient: string;
  policy: 'Allowed' | 'Blocked';
  simulation: 'Succeeded' | 'Failed';
  reason?: string;
};

const initialItems: BatchItem[] = [
  {
    id: 'INT-1048',
    operation: 'ETH transfer',
    asset: 'ETH',
    amount: 0.05,
    recipient: '0x1234...9A4E',
    policy: 'Allowed',
    simulation: 'Succeeded',
  },
  {
    id: 'INT-1049',
    operation: 'USDC transfer',
    asset: 'USDC',
    amount: 250,
    recipient: '0x71C7...8976',
    policy: 'Allowed',
    simulation: 'Succeeded',
  },
  {
    id: 'INT-1050',
    operation: 'Contract approval',
    asset: 'USDC',
    amount: 0,
    recipient: '0xDEF1...4402',
    policy: 'Blocked',
    simulation: 'Failed',
    reason: 'Policy restricts unverified token approvals.',
  },
];

/**
 * Formats numeric token amounts safely to avoid floating-point drift
 * (e.g., 0.1 + 0.2 => 0.30000000000000004).
 */
function formatAmount(value: number): string {
  return Number(value.toFixed(6)).toString();
}

/**
 * Determines whether a batch item is eligible to be included in a batch.
 */
function isItemEligible(item: BatchItem): boolean {
  return item.policy === 'Allowed' && item.simulation === 'Succeeded';
}

/**
 * Maps the current batch phase to a human-readable label and StatusBadge tone.
 */
function getPhaseMeta(phase: BatchPhase): {
  label: string;
  tone: 'success' | 'warning' | 'info' | 'danger';
} {
  switch (phase) {
    case 'completed':
      return { label: 'Completed', tone: 'success' };
    case 'draft':
      return { label: 'Draft', tone: 'warning' };
    case 'verifying':
      return { label: 'Verifying', tone: 'info' };
    case 'verified':
      return { label: 'Verified', tone: 'info' };
    case 'approval':
      return { label: 'Awaiting approval', tone: 'warning' };
  }
}

export function BatchPage() {
  const [items] = useState<BatchItem[]>(initialItems);
  const [selected, setSelected] = useState<string[]>(['INT-1048', 'INT-1049']);
  const [phase, setPhase] = useState<BatchPhase>('draft');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [lastVerifiedAt, setLastVerifiedAt] = useState<string | null>(null);

  // Track verification timeout so we can safely cancel it on unmount or edits
  const verifyTimerRef = useRef<number | null>(null);

  const clearVerifyTimer = () => {
    if (verifyTimerRef.current !== null) {
      window.clearTimeout(verifyTimerRef.current);
      verifyTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearVerifyTimer();
  }, []);

  const eligible = useMemo(() => items.filter(isItemEligible), [items]);
  const blocked = useMemo(() => items.filter((item) => !isItemEligible(item)), [items]);

  const selectedItems = useMemo(
    () => items.filter((item) => selected.includes(item.id) && isItemEligible(item)),
    [items, selected]
  );

  const visibleItems = useMemo(() => {
    if (filter === 'eligible') return eligible;
    if (filter === 'blocked') return blocked;
    return items;
  }, [items, eligible, blocked, filter]);

  const totals = useMemo(() => {
    const result: Record<string, number> = {};
    selectedItems.forEach((item) => {
      if (item.amount > 0) {
        result[item.asset] = Number(((result[item.asset] ?? 0) + item.amount).toFixed(6));
      }
    });
    return result;
  }, [selectedItems]);

  // Dynamic mock gas estimate scaled by selected transaction count
  const estimatedGas = useMemo(() => {
    if (selectedItems.length === 0) return '0 ETH';
    const mockGas = selectedItems.length * 0.0024;
    return `${mockGas.toFixed(4)} ETH (mock)`;
  }, [selectedItems.length]);

  const isLocked = phase === 'verifying' || phase === 'completed';
  const allEligibleSelected =
    eligible.length > 0 && eligible.every((item) => selected.includes(item.id));
  const phaseMeta = getPhaseMeta(phase);

  const invalidateVerification = () => {
    clearVerifyTimer();
    setPhase('draft');
    setLastVerifiedAt(null);
  };

  const toggle = (id: string) => {
    if (isLocked) return;
    invalidateVerification();
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  };

  const removeSelected = (id: string) => {
    if (isLocked) return;
    invalidateVerification();
    setSelected((current) => current.filter((item) => item !== id));
  };

  const handleSelectAllEligible = () => {
    if (isLocked) return;
    invalidateVerification();
    if (allEligibleSelected) {
      setSelected([]);
    } else {
      setSelected(eligible.map((item) => item.id));
    }
  };

  const verify = () => {
    if (selectedItems.length === 0 || phase === 'verifying') return;
    clearVerifyTimer();
    setPhase('verifying');
    verifyTimerRef.current = window.setTimeout(() => {
      verifyTimerRef.current = null;
      setPhase('verified');
      setLastVerifiedAt(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    }, 850);
  };

  const completeMock = () => {
    clearVerifyTimer();
    setPhase('completed');
  };

  const resetToDraft = () => {
    invalidateVerification();
  };

  return (
    <div className="batch-page">
      <section className="assistant-heading">
        <div>
          <p className="muted">Batch state: {phaseMeta.label}</p>
          <h2>Batch transaction manager</h2>
        </div>
        <StatusBadge tone={phaseMeta.tone}>{phaseMeta.label}</StatusBadge>
      </section>

      <div className="batch-layout">
        <section className="panel batch-items" aria-busy={phase === 'verifying'}>
          <div className="panel-head">
            <div>
              <p>Draft membership</p>
              <h3>Transactions</h3>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span className="status-pill info">
                {selectedItems.length} / {eligible.length} selected
              </span>
              {eligible.length > 0 && (
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={handleSelectAllEligible}
                  disabled={isLocked}
                >
                  {allEligibleSelected ? 'Clear all' : 'Select eligible'}
                </button>
              )}
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Filter batch transactions"
            style={{
              display: 'flex',
              gap: '0.5rem',
              marginBottom: '0.75rem',
              flexWrap: 'wrap',
            }}
          >
            {(
              [
                { key: 'all', label: `All (${items.length})` },
                { key: 'eligible', label: `Eligible (${eligible.length})` },
                { key: 'blocked', label: `Blocked (${blocked.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={filter === tab.key}
                className={`button ${filter === tab.key ? 'button-primary' : 'button-secondary'}`}
                onClick={() => setFilter(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="batch-list">
            {visibleItems.map((item) => {
              const canSelect = isItemEligible(item);
              const isSelected = selected.includes(item.id) && canSelect;

              return (
                <article
                  className={`batch-row ${isSelected ? 'selected' : ''}`}
                  key={item.id}
                >
                  <label className="batch-check">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      disabled={!canSelect || isLocked}
                      onChange={() => toggle(item.id)}
                      aria-label={`Select ${item.operation} ${item.id}`}
                    />
                    <span />
                  </label>

                  <div className="batch-item-main">
                    <strong>{item.operation}</strong>
                    <small className="mono">
                      {item.id} · {item.recipient}
                    </small>
                    {!canSelect && item.reason && (
                      <small className="muted">{item.reason}</small>
                    )}
                  </div>

                  <div className="batch-item-status">
                    <StatusBadge tone={item.policy === 'Allowed' ? 'success' : 'danger'}>
                      {item.policy}
                    </StatusBadge>
                    <small>{item.simulation}</small>
                  </div>

                  <strong className="batch-amount">
                    {item.amount > 0
                      ? `${formatAmount(item.amount)} ${item.asset}`
                      : 'No token amount'}
                  </strong>

                  {isSelected && !isLocked && (
                    <button
                      className="icon-button"
                      type="button"
                      onClick={() => removeSelected(item.id)}
                      aria-label={`Remove ${item.operation} from batch`}
                      title="Remove from batch"
                    >
                      <Icon name="close" />
                    </button>
                  )}
                </article>
              );
            })}
          </div>

          {blocked.length > 0 && (
            <div className="blocked-row">
              <Icon name="close" />
              <div>
                <strong>
                  {blocked.length} blocked{' '}
                  {blocked.length === 1 ? 'transaction' : 'transactions'} excluded
                </strong>
                <p>Blocked items cannot enter an executable batch.</p>
              </div>
            </div>
          )}
        </section>

        <aside className="panel batch-summary" aria-live="polite">
          <div className="panel-head">
            <div>
              <p>Display-only summary</p>
              <h3>Batch summary</h3>
            </div>
          </div>

          <div className="batch-counts">
            <div>
              <strong>{eligible.length}</strong>
              <span>Eligible</span>
            </div>
            <div>
              <strong>{blocked.length}</strong>
              <span>Blocked</span>
            </div>
            <div>
              <strong>{selectedItems.length}</strong>
              <span>Selected</span>
            </div>
          </div>

          <div className="batch-totals">
            <span>Asset totals</span>
            {Object.keys(totals).length > 0 ? (
              Object.entries(totals).map(([asset, amount]) => (
                <strong key={asset}>
                  {formatAmount(amount)} {asset}
                </strong>
              ))
            ) : (
              <span className="muted">No assets selected</span>
            )}
          </div>

          <dl className="batch-meta">
            <div>
              <dt>Estimated gas</dt>
              <dd>{estimatedGas}</dd>
            </div>
            <div>
              <dt>Risk</dt>
              <dd>{selectedItems.length > 0 ? 'Low advisory' : 'None'}</dd>
            </div>
            <div>
              <dt>Execution</dt>
              <dd>Mechanism not configured</dd>
            </div>
            <div>
              <dt>Atomicity</dt>
              <dd>Unknown until contract is confirmed</dd>
            </div>
          </dl>

          {phase === 'draft' && (
            <button
              className="button button-primary button-full"
              type="button"
              onClick={verify}
              disabled={selectedItems.length === 0}
            >
              {selectedItems.length === 0
                ? 'Select transactions to verify'
                : `Run mock verification (${selectedItems.length})`}
            </button>
          )}

          {phase === 'verifying' && (
            <button className="button button-secondary button-full" type="button" disabled>
              <span className="loading-mark small-loading" />
              Verifying exact batch
            </button>
          )}

          {phase === 'verified' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <button
                className="button button-primary button-full"
                type="button"
                onClick={() => setPhase('approval')}
              >
                Continue to approval
              </button>
              <button
                className="button button-secondary button-full"
                type="button"
                onClick={resetToDraft}
              >
                Edit selection
              </button>
              <p className="batch-validation" role="status">
                <Icon name="check" />
                Exact batch mock validation passed
                {lastVerifiedAt ? ` at ${lastVerifiedAt}` : ''}
              </p>
            </div>
          )}

          {phase === 'approval' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div className="draft-notice">
                <Icon name="lock" />
                <p>
                  This mock approval will not request a wallet signature or broadcast a transaction.
                </p>
              </div>
              <button
                className="button button-primary button-full"
                type="button"
                onClick={completeMock}
              >
                Confirm mock batch
              </button>
              <button
                className="button button-secondary button-full"
                type="button"
                onClick={() => setPhase('verified')}
              >
                Back to summary
              </button>
            </div>
          )}

          {phase === 'completed' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div className="batch-complete" role="status">
                <Icon name="check" />
                <strong>Mock batch completed</strong>
                <p>
                  {selectedItems.length}{' '}
                  {selectedItems.length === 1 ? 'transaction' : 'transactions'} processed in mock
                  mode. No on-chain execution occurred.
                </p>
              </div>
              <button
                className="button button-secondary button-full"
                type="button"
                onClick={resetToDraft}
              >
                Start new draft
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}