import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app } from './server.js';
import { store } from './store.js';

beforeEach(() => {
  store.users.clear();
  store.intents.clear();
  store.evaluations.clear();
  store.simulations.clear();
  store.risks.clear();
  store.batches.clear();
  store.executions.clear();
  store.audit.clear();
});

describe('IntentGuard API', () => {
  it('registers, creates an intent, evaluates policy, and rejects a blocked amount', async () => {
    const agent = request.agent(app);
    const registration = await agent.post('/api/auth/register').send({
      name: 'Test User',
      email: 'test@example.com',
      password: 'password123',
    });
    expect(registration.status).toBe(201);

    const allowed = await agent.post('/api/intents').send({
      prompt: 'Send 0.05 ETH to 0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
      account: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
      chainId: 1,
    });
    expect(allowed.status).toBe(201);
    const intentId = allowed.body.draft.id as string;

    const evaluation = await agent.post('/api/policies/evaluate').send({
      intentId,
      account: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
      chainId: 1,
    });
    expect(evaluation.status).toBe(201);
    expect(evaluation.body.decision).toBe('allow');

    const blocked = await agent.post('/api/intents').send({
      prompt: 'Send 2 ETH to 0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
      account: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
      chainId: 1,
    });
    const blockedEvaluation = await agent.post('/api/policies/evaluate').send({
      intentId: blocked.body.draft.id,
      account: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
      chainId: 1,
    });
    expect(blockedEvaluation.body.decision).toBe('deny');

    const blockedSimulation = await agent.post('/api/simulations').send({
      intentId: blocked.body.draft.id,
      evaluationId: blockedEvaluation.body.evaluationId,
    });
    expect(blockedSimulation.status).toBe(409);
  });

  it('requires authentication for protected resources', async () => {
    const response = await request(app).get('/api/intents/intent_test');
    expect(response.status).toBe(401);
  });

  it('validates malformed intent input', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
      name: 'Test User',
      email: 'validation@example.com',
      password: 'password123',
    });
    const response = await agent.post('/api/intents').send({
      prompt: 'Send 0.05 ETH to 0x1234',
    });
    expect(response.status).toBe(422);
  });
});
