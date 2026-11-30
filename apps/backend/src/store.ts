import type { AuthUser, IntentDraft } from './types.js';
import { randomUUID } from 'node:crypto';

type StoredUser = AuthUser & { passwordHash: string };

export type PolicyRule = {
  id: string;
  name: string;
  limit: string;
  enabled: boolean;
};

export type PolicyEvaluation = {
  evaluationId: string;
  userId: string;
  intentId: string;
  decision: 'allow' | 'deny' | 'indeterminate';
  evaluatedAt: string;
  contextVersion: string;
  findings: Array<{ code: string; severity: 'info' | 'warning' | 'block'; message: string }>;
};

export type SimulationResult = {
  simulationId: string;
  intentId: string;
  evaluationId: string;
  status: 'succeeded' | 'failed' | 'unknown';
  simulatedAt: string;
  gasEstimate: string;
  affectedAssets: Array<{ asset: string; change: string }>;
  warnings: string[];
};

export type RiskResult = {
  analysisId: string;
  simulationId: string;
  classification: 'low' | 'moderate' | 'high' | 'unknown';
  analyzedAt: string;
  findings: Array<{ severity: 'info' | 'warning' | 'critical'; title: string; evidence: string }>;
};

export type Batch = {
  id: string;
  userId: string;
  intentIds: string[];
  status: 'draft' | 'validating' | 'ready' | 'awaiting_approval' | 'submitted' | 'cancelled';
  createdAt: string;
  updatedAt: string;
};

export type Execution = {
  id: string;
  userId: string;
  intentId: string;
  status: 'awaiting_wallet' | 'rejected' | 'submitted' | 'pending' | 'confirmed' | 'reverted' | 'unknown';
  transactionHash: string | null;
  account: string | null;
  chainId: number | null;
  updatedAt: string;
};

export type AuditEvent = {
  id: string;
  userId: string;
  occurredAt: string;
  category: 'auth' | 'wallet' | 'intent' | 'policy' | 'simulation' | 'risk' | 'batch' | 'execution';
  action: string;
  status: 'success' | 'blocked' | 'failed';
  details: Record<string, string>;
};

class MemoryStore {
  users = new Map<string, StoredUser>();
  intents = new Map<string, IntentDraft>();
  evaluations = new Map<string, PolicyEvaluation>();
  simulations = new Map<string, SimulationResult>();
  risks = new Map<string, RiskResult>();
  batches = new Map<string, Batch>();
  executions = new Map<string, Execution>();
  audit = new Map<string, AuditEvent>();
  rules: PolicyRule[] = [
    { id: 'rule_daily', name: 'Daily transfer limit', limit: '1.00 ETH', enabled: true },
    { id: 'rule_weekly', name: 'Weekly spending limit', limit: '5.00 ETH', enabled: true },
    { id: 'rule_contract', name: 'Contract allowlist', limit: 'Trusted contracts only', enabled: true },
    { id: 'rule_recipient', name: 'New recipient approval', limit: 'Manual review', enabled: true },
  ];

  addAudit(event: Omit<AuditEvent, 'id' | 'occurredAt'>) {
    const record: AuditEvent = { id: randomUUID(), occurredAt: new Date().toISOString(), ...event };
    this.audit.set(record.id, record);
    return record;
  }
}

export const store = new MemoryStore();
