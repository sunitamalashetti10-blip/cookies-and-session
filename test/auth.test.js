process.env.SESSION_SECRET ||= 'test-only-session-secret';

const assert = require('node:assert/strict');
const { beforeEach, test } = require('node:test');
const request = require('supertest');
const { app, usersByEmail } = require('../server');

beforeEach(() => {
  usersByEmail.clear();
});

test('registers an account, protects a route, and ends its session on logout', async () => {
  const browser = request.agent(app);
  const registration = await browser
    .post('/api/register')
    .send({ name: 'Taylor User', email: 'Taylor@example.com', password: 'a-safe-passphrase' })
    .expect(201);

  assert.equal(registration.body.user.email, 'taylor@example.com');
  assert.equal('passwordHash' in registration.body.user, false);
  assert.match(registration.headers['set-cookie'][0], /HttpOnly/i);
  assert.equal(usersByEmail.get('taylor@example.com').passwordHash.startsWith('$2'), true);

  await browser.get('/api/private').expect(200);
  await browser.post('/api/logout').expect(200, { ok: true });
  await browser.get('/api/private').expect(401);
});

test('rejects invalid registration and duplicate email addresses', async () => {
  const browser = request.agent(app);
  await browser
    .post('/api/register')
    .send({ name: 'T', email: 'not-an-email', password: 'short' })
    .expect(400);

  const account = { name: 'Taylor User', email: 'taylor@example.com', password: 'a-safe-passphrase' };
  await browser.post('/api/register').send(account).expect(201);
  await request(app)
    .post('/api/register')
    .send({ ...account, email: 'TAYLOR@example.com' })
    .expect(409);
});

test('authenticates registered users and rejects an incorrect password', async () => {
  await request(app)
    .post('/api/register')
    .send({ name: 'Morgan User', email: 'morgan@example.com', password: 'correct-horse-battery' })
    .expect(201);

  await request(app)
    .post('/api/login')
    .send({ email: 'morgan@example.com', password: 'wrong-password' })
    .expect(401);

  const browser = request.agent(app);
  await browser
    .post('/api/login')
    .send({ email: 'MORGAN@example.com', password: 'correct-horse-battery' })
    .expect(200);
  await browser.get('/api/me').expect(200, {
    user: {
      id: usersByEmail.get('morgan@example.com').id,
      name: 'Morgan User',
      email: 'morgan@example.com'
    }
  });
});
