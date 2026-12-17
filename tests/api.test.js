const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');

describe('Express app routes and middleware', () => {
  it('GET / returns API metadata', async () => {
    const res = await request(app).get('/');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.docs, '/api-docs');
  });

  it('GET /api/v1/health returns ok', async () => {
    const res = await request(app).get('/api/v1/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
  });

  it('GET /api-docs/ serves Swagger UI HTML', async () => {
    const res = await request(app).get('/api-docs/');
    assert.equal(res.status, 200);
    assert.match(res.text, /Swagger UI/i);
  });

  it('POST /api/v1/auth/register rejects invalid payload with 400 validation details', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'A', email: 'not-an-email', password: '123' });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.equal(res.body.message, 'Validation failed');
    assert.ok(Array.isArray(res.body.details));
    assert.ok(res.body.details.length >= 3);
  });

  it('GET /api/v1/groups blocks unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/v1/groups');
    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  it('unknown route returns 404 JSON error', async () => {
    const res = await request(app).get('/api/v1/nonexistent');
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });
});
