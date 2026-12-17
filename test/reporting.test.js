import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from '../src/server.js';

const server = createServer();
let baseUrl;

before(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

async function getJson(path) {
  const response = await fetch(`${baseUrl}${path}`);
  return { response, body: await response.json() };
}

test('metadata stays lazy and generation reuses each report instance', async () => {
  let result = await getJson('/api/metrics');
  assert.equal(result.response.status, 200);
  assert.deepEqual(result.body, { total_instantiations: 0 });

  result = await getJson('/api/reports');
  assert.equal(result.response.status, 200);
  assert.deepEqual(result.body, [
    { id: 'report-1', title: 'Financial Q1', required_role: 'admin' },
    { id: 'report-2', title: 'User Analytics', required_role: 'manager' },
    { id: 'report-3', title: 'System Status', required_role: 'guest' }
  ]);
  assert.equal((await getJson('/api/metrics')).body.total_instantiations, 0);

  for (let attempt = 0; attempt < 4; attempt += 1) {
    result = await getJson('/api/reports/report-3/generate?role=guest');
    assert.equal(result.response.status, 200);
    assert.deepEqual(result.body, {
      id: 'report-3',
      content: 'Report content for System Status'
    });
  }
  assert.equal((await getJson('/api/metrics')).body.total_instantiations, 1);
});

test('protection proxy denies before generation and permits an exact role match', async () => {
  let result = await getJson('/api/reports/report-1/generate?role=guest');
  assert.equal(result.response.status, 403);
  assert.deepEqual(result.body, { error: 'Access Denied' });
  assert.equal((await getJson('/api/metrics')).body.total_instantiations, 1);

  result = await getJson('/api/reports/report-1/generate?role=admin');
  assert.equal(result.response.status, 200);
  assert.deepEqual(result.body, {
    id: 'report-1',
    content: 'Report content for Financial Q1'
  });
  assert.equal((await getJson('/api/metrics')).body.total_instantiations, 2);
});

test('missing reports return the specified 404 and metrics can be reset', async () => {
  let result = await getJson('/api/reports/non-existent-report/generate?role=admin');
  assert.equal(result.response.status, 404);
  assert.deepEqual(result.body, { error: 'Report not found' });

  const response = await fetch(`${baseUrl}/api/metrics/reset`, { method: 'POST' });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { message: 'Metrics reset successfully' });
  assert.equal((await getJson('/api/metrics')).body.total_instantiations, 0);

  result = await getJson('/health');
  assert.equal(result.response.status, 200);
});