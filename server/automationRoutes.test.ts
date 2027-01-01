import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import express from 'express';
import type { GoogleGenAI } from '@google/genai';
import { mountAutomation } from './automationRoutes.ts';

test('portfolio automation routes serve JSON and protect private actions', async t => {
  const app = express();
  app.use(express.json());
  let enabled = false;
  const draft = { subject: 'Meeting', reply: 'Can we meet on Friday?', tone: 'friendly', followUpSuggestions: [] };
  const mock = { interactions: { create: async () => ({ output_text: JSON.stringify(draft) }) } };
  mountAutomation(app, () => enabled ? mock as unknown as GoogleGenAI : null);
  const server = app.listen(0, '127.0.0.1');
  t.after(() => { server.close(); });
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const request = (path: string, body?: unknown) => fetch('http://127.0.0.1:' + address.port + '/api/' + path,
    body ? { method: 'POST', headers: { 'Content-Type':'application/json' }, body: JSON.stringify(body) } : {});
  assert.equal((await request('kl-automate/tools')).status, 200);
  for (const route of ['automation/history','automation/analytics','kl-automate/preferences']) {
    assert.equal((await request(route)).status, 401);
  }
  for (const action of ['execute-email','n8n-webhook']) {
    assert.equal((await request('kl-automate/integrations/' + action, {confirmed:true})).status, 401);
  }
  assert.equal((await request('kl-automate/workflows/execute', {nodes:[{type:'email'}]})).status, 401);
  for (const tool of ['classify','summarize','email','content','planner']) {
    assert.equal((await request('automation/' + tool, {})).status, 400);
  }
  const email = {incomingMessage:'Can we schedule a project meeting next week?'};
  assert.equal((await request('automation/email',email)).status, 503);
  enabled = true;
  const response = await request('automation/email',email);
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.output.reply, draft.reply);
  assert.equal(data.historySaved,false);
});
