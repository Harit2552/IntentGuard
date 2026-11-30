import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import { isProduction } from '../config/env.js';
import { authMiddleware, signSession } from '../middleware/auth.js';
import { ApiError } from '../middleware/errors.js';
import { store, type Batch, type Execution, type PolicyEvaluation, type RiskResult, type SimulationResult } from '../store.js';
import type { AuthenticatedRequest, IntentDraft } from '../types.js';

const router = Router();
const addressSchema = z.string().regex(/^0x[a-fA-F0-9]{40}$/);
const emailSchema = z.string().trim().email().max(254);

router.post('/auth/register', async (request, response) => {
  const body = z.object({
    name: z.string().trim().min(2).max(80),
    email: emailSchema,
    password: z.string().min(8).max(128),
  }).parse(request.body);
  const normalizedEmail = body.email.toLowerCase();
  if ([...store.users.values()].some((user) => user.email.toLowerCase() === normalizedEmail)) {
    throw new ApiError(409, 'EMAIL_EXISTS', 'An account with this email already exists.');
  }
  const id = randomUUID();
  const user = { id, displayName: body.name, email: normalizedEmail, passwordHash: await bcrypt.hash(body.password, 12) };
  store.users.set(id, user);
  const publicUser = { id: user.id, displayName: user.displayName, email: user.email };
  const token = signSession(publicUser);
  response.cookie('intentguard_session', token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    maxAge: 8 * 60 * 60 * 1000,
  });
  store.addAudit({ userId: id, category: 'auth', action: 'register', status: 'success', details: {} });
  response.status(201).json(publicUser);
});

router.post('/auth/login', async (request, response) => {
  const body = z.object({ email: emailSchema, password: z.string().min(1).max(128) }).parse(request.body);
  const user = [...store.users.values()].find((item) => item.email.toLowerCase() === body.email.toLowerCase());
  if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  }
  const publicUser = { id: user.id, displayName: user.displayName, email: user.email };
  const token = signSession(publicUser);
  response.cookie('intentguard_session', token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    maxAge: 8 * 60 * 60 * 1000,
  });
  store.addAudit({ userId: user.id, category: 'auth', action: 'login', status: 'success', details: {} });
  response.json(publicUser);
});

router.post('/auth/logout', authMiddleware, (request: AuthenticatedRequest, response) => {
  if (request.authUser) store.addAudit({ userId: request.authUser.id, category: 'auth', action: 'logout', status: 'success', details: {} });
  response.clearCookie('intentguard_session');
  response.status(204).end();
});

router.get('/auth/me', authMiddleware, (request: AuthenticatedRequest, response) => {
  if (!request.authUser) throw new ApiError(401, 'UNAUTHENTICATED', 'Authentication is required.');
  response.json(request.authUser);
});

router.use(authMiddleware);

router.post('/intents', (request: AuthenticatedRequest, response) => {
  const body = z.object({
    prompt: z.string().trim().min(1).max(2000),
    account: addressSchema.nullable().optional(),
    chainId: z.number().int().default(1),
  }).parse(request.body);
  const userId = requireUser(request).id;
  const amountMatch = body.prompt.match(/(?:^|\s)([0-9]+(?:\.[0-9]+)?)\s*(ETH)\b/i);
  const addressMatch = body.prompt.match(/0x[a-fA-F0-9]{40}\b/i);
  const transferRequested = /\b(?:send|transfer)\b/i.test(body.prompt);
  if (!transferRequested) {
    throw new ApiError(422, 'UNSUPPORTED_INTENT', 'No supported ETH transfer instruction was found.');
  }
  if (!amountMatch) throw new ApiError(422, 'MISSING_AMOUNT', 'A positive ETH amount is required.');
  if (!addressMatch) throw new ApiError(422, 'MISSING_RECIPIENT', 'A complete 40-character recipient address is required.');
  const amount = amountMatch[1];
  const chainId = body.chainId;
  if (chainId !== 1 && chainId !== 11155111) {
    throw new ApiError(422, 'UNSUPPORTED_NETWORK', 'Only Ethereum Mainnet and Ethereum Sepolia are supported.');
  }
  const intent: IntentDraft = {
    id: `intent_${randomUUID()}`,
    userId,
    operation: 'transfer',
    asset: 'ETH',
    amount,
    recipient: addressMatch[0],
    network: chainId === 1 ? 'Ethereum Mainnet' : 'Ethereum Sepolia',
    chainId,
    account: body.account ?? null,
    limit: /\bdaily\b/i.test(body.prompt) ? 'Daily limit applied' : 'No explicit limit provided',
    draftVersion: 1,
    createdAt: new Date().toISOString(),
  };
  store.intents.set(intent.id, intent);
  store.addAudit({ userId, category: 'intent', action: 'generate', status: 'success', details: { intentId: intent.id } });
  response.status(201).json({
    draft: intent,
    message: 'The draft requires deterministic policy evaluation and user review.',
    notices: ['AI extraction is unavailable or non-configured; only deterministic ETH transfer syntax was recognized.', 'Policy evaluation is required.'],
  });
});

router.get('/intents/:intentId', (request: AuthenticatedRequest, response) => {
  const intentId = firstParam(request.params.intentId);
  const intent = ownedIntent(request, intentId);
  response.json(intent);
});

router.get('/policies', (request: AuthenticatedRequest, response) => {
  void requireUser(request);
  response.json(store.rules);
});

router.patch('/policies/:ruleId', (request: AuthenticatedRequest, response) => {
  const body = z.object({ enabled: z.boolean(), limit: z.string().trim().min(1).max(200).optional() }).parse(request.body);
  const rule = store.rules.find((item) => item.id === firstParam(request.params.ruleId));
  if (!rule) throw new ApiError(404, 'POLICY_NOT_FOUND', 'The policy rule was not found.');
  if (body.limit !== undefined) rule.limit = body.limit;
  rule.enabled = body.enabled;
  store.addAudit({ userId: requireUser(request).id, category: 'policy', action: 'update', status: 'success', details: { ruleId: rule.id } });
  response.json(rule);
});

router.post('/policies/evaluate', (request: AuthenticatedRequest, response) => {
  const body = z.object({ intentId: z.string().min(1), account: addressSchema, chainId: z.number().int() }).parse(request.body);
  const intent = ownedIntent(request, body.intentId);
  if (intent.chainId !== body.chainId) throw new ApiError(409, 'CONTEXT_MISMATCH', 'The wallet chain does not match the intent.');
  if (intent.account && intent.account.toLowerCase() !== body.account.toLowerCase()) {
    throw new ApiError(409, 'CONTEXT_MISMATCH', 'The wallet account does not match the intent.');
  }
  const amount = Number(intent.amount);
  const dailyLimitEnabled = store.rules.find((rule) => rule.name === 'Daily transfer limit')?.enabled;
  const deny = dailyLimitEnabled === true && amount > 1;
  const evaluation: PolicyEvaluation = {
    evaluationId: `eval_${randomUUID()}`,
    userId: intent.userId,
    intentId: intent.id,
    decision: deny ? 'deny' : 'allow',
    evaluatedAt: new Date().toISOString(),
    contextVersion: 'policy-v1',
    findings: deny
      ? [{ code: 'DAILY_LIMIT_EXCEEDED', severity: 'block', message: 'The ETH amount exceeds the configured daily limit.' }]
      : [{ code: 'DAILY_LIMIT', severity: 'info', message: 'The request remains within the configured daily limit.' }],
  };
  store.evaluations.set(evaluation.evaluationId, evaluation);
  store.addAudit({ userId: intent.userId, category: 'policy', action: 'evaluate', status: deny ? 'blocked' : 'success', details: { intentId: intent.id, evaluationId: evaluation.evaluationId } });
  response.status(201).json(evaluation);
});

router.post('/simulations', (request: AuthenticatedRequest, response) => {
  const body = z.object({ intentId: z.string(), evaluationId: z.string() }).parse(request.body);
  const intent = ownedIntent(request, body.intentId);
  const evaluation = store.evaluations.get(body.evaluationId);
  if (!evaluation || evaluation.intentId !== intent.id || evaluation.userId !== intent.userId) {
    throw new ApiError(409, 'EVALUATION_REQUIRED', 'A matching policy evaluation is required.');
  }
  if (evaluation.decision !== 'allow') throw new ApiError(409, 'POLICY_BLOCKED', 'Blocked intents cannot be simulated for execution.');
  const result: SimulationResult = {
    simulationId: `sim_${randomUUID()}`,
    intentId: intent.id,
    evaluationId: evaluation.evaluationId,
    status: 'unknown',
    simulatedAt: new Date().toISOString(),
    gasEstimate: 'Unavailable',
    affectedAssets: [{ asset: 'ETH', change: `-${intent.amount} ETH (estimated, confirmation required)` }],
    warnings: ['Live RPC simulation is not configured. No transaction revert or balance guarantee is available.'],
  };
  store.simulations.set(result.simulationId, result);
  store.addAudit({ userId: intent.userId, category: 'simulation', action: 'simulate', status: 'success', details: { intentId: intent.id, simulationId: result.simulationId } });
  response.status(201).json(result);
});

router.post('/risk', (request: AuthenticatedRequest, response) => {
  const body = z.object({ simulationId: z.string() }).parse(request.body);
  const simulation = store.simulations.get(body.simulationId);
  if (!simulation) throw new ApiError(404, 'SIMULATION_NOT_FOUND', 'The simulation was not found.');
  const intent = ownedIntent(request, simulation.intentId);
  const risk: RiskResult = {
    analysisId: `risk_${randomUUID()}`,
    simulationId: simulation.simulationId,
    classification: 'unknown',
    analyzedAt: new Date().toISOString(),
    findings: [
      { severity: 'warning', title: 'Simulation unavailable', evidence: 'Live transaction simulation and reliable threat intelligence are not configured.' },
      { severity: 'info', title: 'Native transfer', evidence: `The draft is a native ETH transfer to ${intent.recipient}.` },
    ],
  };
  store.risks.set(risk.analysisId, risk);
  store.addAudit({ userId: intent.userId, category: 'risk', action: 'analyze', status: 'success', details: { analysisId: risk.analysisId } });
  response.status(201).json(risk);
});

router.post('/executions', (request: AuthenticatedRequest, response) => {
  const body = z.object({
    intentId: z.string(),
    evaluationId: z.string(),
    account: addressSchema,
    chainId: z.number().int(),
  }).parse(request.body);
  const intent = ownedIntent(request, body.intentId);
  const evaluation = store.evaluations.get(body.evaluationId);
  if (!evaluation || evaluation.intentId !== intent.id || evaluation.decision !== 'allow') {
    throw new ApiError(409, 'NOT_ELIGIBLE', 'Only an allowlisted and policy-approved intent can enter wallet review.');
  }
  if (intent.chainId !== body.chainId) throw new ApiError(409, 'CHAIN_MISMATCH', 'The wallet chain does not match the intent.');
  if (intent.account && intent.account.toLowerCase() !== body.account.toLowerCase()) {
    throw new ApiError(409, 'ACCOUNT_MISMATCH', 'The wallet account does not match the intent.');
  }
  const execution: Execution = {
    id: `exec_${randomUUID()}`,
    userId: intent.userId,
    intentId: intent.id,
    status: 'awaiting_wallet',
    transactionHash: null,
    account: body.account,
    chainId: body.chainId,
    updatedAt: new Date().toISOString(),
  };
  store.executions.set(execution.id, execution);
  store.addAudit({ userId: intent.userId, category: 'execution', action: 'wallet_review', status: 'success', details: { executionId: execution.id } });
  response.status(201).json({
    execution,
    walletRequest: {
      chainId: body.chainId,
      to: intent.recipient,
      value: toWei(intent.amount),
      data: '0x',
    },
  });
});

router.patch('/executions/:executionId', (request: AuthenticatedRequest, response) => {
  const body = z.object({
    status: z.enum(['rejected', 'submitted', 'pending', 'confirmed', 'reverted', 'unknown']),
    transactionHash: z.string().regex(/^0x[a-fA-F0-9]{64}$/).nullable().optional(),
  }).parse(request.body);
  const execution = ownedExecution(request, firstParam(request.params.executionId));
  if ((body.status === 'submitted' || body.status === 'pending' || body.status === 'confirmed') && !body.transactionHash) {
    throw new ApiError(422, 'HASH_REQUIRED', 'A transaction hash is required for submitted or confirmed transactions.');
  }
  execution.status = body.status;
  execution.transactionHash = body.transactionHash ?? execution.transactionHash;
  execution.updatedAt = new Date().toISOString();
  store.addAudit({ userId: execution.userId, category: 'execution', action: body.status, status: body.status === 'reverted' ? 'failed' : 'success', details: { executionId: execution.id } });
  response.json(execution);
});

router.get('/executions/:executionId', (request: AuthenticatedRequest, response) => {
  response.json(ownedExecution(request, firstParam(request.params.executionId)));
});

router.post('/batches', (request: AuthenticatedRequest, response) => {
  const body = z.object({ intentIds: z.array(z.string()).min(1).max(50) }).parse(request.body);
  const userId = requireUser(request).id;
  const uniqueIds = [...new Set(body.intentIds)];
  for (const id of uniqueIds) ownedIntent(request, id);
  const batch: Batch = {
    id: `batch_${randomUUID()}`,
    userId,
    intentIds: uniqueIds,
    status: 'draft',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  store.batches.set(batch.id, batch);
  store.addAudit({ userId, category: 'batch', action: 'create', status: 'success', details: { batchId: batch.id } });
  response.status(201).json(batch);
});

router.patch('/batches/:batchId', (request: AuthenticatedRequest, response) => {
  const body = z.object({ intentIds: z.array(z.string()).min(1).max(50).optional(), status: z.enum(['draft', 'cancelled']).optional() }).parse(request.body);
  const batch = ownedBatch(request, firstParam(request.params.batchId));
  if (body.intentIds) {
    const uniqueIds = [...new Set(body.intentIds)];
    for (const id of uniqueIds) ownedIntent(request, id);
    batch.intentIds = uniqueIds;
  }
  if (body.status) batch.status = body.status;
  batch.updatedAt = new Date().toISOString();
  store.addAudit({ userId: batch.userId, category: 'batch', action: 'update', status: 'success', details: { batchId: batch.id } });
  response.json(batch);
});

router.post('/batches/:batchId/validate', (request: AuthenticatedRequest, response) => {
  const batch = ownedBatch(request, firstParam(request.params.batchId));
  const items = batch.intentIds.map((intentId) => {
    ownedIntent(request, intentId);
    const evaluation = [...store.evaluations.values()].find((item) => item.intentId === intentId);
    const simulation = [...store.simulations.values()].find((item) => item.intentId === intentId);
    return {
      intentId,
      policy: evaluation?.decision ?? 'indeterminate',
      simulation: simulation?.status ?? 'unknown',
      eligible: evaluation?.decision === 'allow' && simulation?.status === 'succeeded',
    };
  });
  batch.status = items.every((item) => item.eligible) ? 'ready' : 'draft';
  batch.updatedAt = new Date().toISOString();
  response.json({ batchId: batch.id, status: batch.status, items, payloadHash: payloadHash(batch) });
});

router.get('/audit', (request: AuthenticatedRequest, response) => {
  const query = z.object({ category: z.string().optional(), cursor: z.string().optional(), limit: z.coerce.number().int().min(1).max(100).default(20) }).parse(request.query);
  const userId = requireUser(request).id;
  let events = [...store.audit.values()].filter((event) => event.userId === userId);
  if (query.category) events = events.filter((event) => event.category === query.category);
  events.sort((left, right) => right.occurredAt.localeCompare(left.occurredAt));
  const cursorIndex = query.cursor ? events.findIndex((event) => event.id === query.cursor) : -1;
  const start = cursorIndex >= 0 ? cursorIndex + 1 : 0;
  const page = events.slice(start, start + query.limit);
  response.json({ items: page, nextCursor: page.length === query.limit ? page[page.length - 1]?.id ?? null : null });
});

router.get('/dashboard', (request: AuthenticatedRequest, response) => {
  const userId = requireUser(request).id;
  const executions = [...store.executions.values()].filter((item) => item.userId === userId);
  const batches = [...store.batches.values()].filter((item) => item.userId === userId);
  const violations = [...store.evaluations.values()].filter((item) => item.userId === userId && item.decision !== 'allow').length;
  response.json({
    walletAware: true,
    transactions: executions.length,
    confirmed: executions.filter((item) => item.status === 'confirmed').length,
    pending: executions.filter((item) => item.status === 'submitted' || item.status === 'pending').length,
    blocked: violations,
    batches: batches.length,
  });
});

router.get('/monitoring/events', (request: AuthenticatedRequest, response) => {
  const userId = requireUser(request).id;
  const events = [...store.audit.values()].filter((event) => event.userId === userId).sort((left, right) => right.occurredAt.localeCompare(left.occurredAt)).slice(0, 50);
  response.json({ items: events });
});

function requireUser(request: AuthenticatedRequest) {
  if (!request.authUser) throw new ApiError(401, 'UNAUTHENTICATED', 'Authentication is required.');
  return request.authUser;
}

function ownedIntent(request: AuthenticatedRequest, intentId: string) {
  const intent = store.intents.get(intentId);
  const userId = requireUser(request).id;
  if (!intent || intent.userId !== userId) throw new ApiError(404, 'INTENT_NOT_FOUND', 'The intent was not found.');
  return intent;
}

function ownedExecution(request: AuthenticatedRequest, executionId: string) {
  const execution = store.executions.get(executionId);
  const userId = requireUser(request).id;
  if (!execution || execution.userId !== userId) throw new ApiError(404, 'EXECUTION_NOT_FOUND', 'The execution was not found.');
  return execution;
}

function ownedBatch(request: AuthenticatedRequest, batchId: string) {
  const batch = store.batches.get(batchId);
  const userId = requireUser(request).id;
  if (!batch || batch.userId !== userId) throw new ApiError(404, 'BATCH_NOT_FOUND', 'The batch was not found.');
  return batch;
}

function payloadHash(batch: Batch) {
  let hash = 0;
  for (const char of `${batch.id}:${batch.intentIds.join(',')}`) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return `0x${hash.toString(16).padStart(64, '0')}`;
}

function firstParam(value: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

function toWei(amount: string) {
  const [whole, fraction = ''] = amount.split('.');
  const padded = `${fraction}${'0'.repeat(18)}`.slice(0, 18);
  return (BigInt(whole) * 10n ** 18n + BigInt(padded || '0')).toString();
}

export { router as apiRouter };
