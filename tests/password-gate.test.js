import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkPassword } from '../password-gate.js';
import middleware from '../middleware.js';

const credentials = (value) => `Basic ${Buffer.from(value).toString('base64')}`;

test('requires a configured password even for requests with credentials', () => {
  assert.equal(checkPassword(credentials('user:password'), undefined)?.status, 503);
  assert.equal(checkPassword(null, '')?.status, 503);
});

test('challenges missing or incorrect credentials', () => {
  for (const header of [null, 'Bearer token', credentials('user:wrong'), credentials('password')]) {
    const response = checkPassword(header, 'password');
    assert.equal(response?.status, 401);
    assert.match(response.headers['WWW-Authenticate'], /^Basic /);
    assert.equal(response.headers['Cache-Control'], 'no-store');
  }
});

test('allows any username and passwords containing colons', () => {
  assert.equal(checkPassword(credentials('user:pass:word'), 'pass:word'), null);
  assert.equal(checkPassword(credentials(':pass:word'), 'pass:word'), null);
});

test('Vercel middleware challenges, continues, or fails closed', (context) => {
  const originalPassword = process.env.LOCAL_SITE_PASSWORD;
  const request = (authorization) => new Request('https://example.test/pics/image.jpg', {
    headers: authorization ? { authorization } : {},
  });

  try {
    process.env.LOCAL_SITE_PASSWORD = 'password';
    assert.equal(middleware(request()).status, 401);
    assert.equal(middleware(request(credentials('user:wrong'))).status, 401);
    assert.equal(middleware(request(credentials('user:password'))).headers.get('x-middleware-next'), '1');

    delete process.env.LOCAL_SITE_PASSWORD;
    context.mock.method(console, 'error', () => {});
    assert.equal(middleware(request(credentials('user:password'))).status, 503);
  } finally {
    if (originalPassword === undefined) delete process.env.LOCAL_SITE_PASSWORD;
    else process.env.LOCAL_SITE_PASSWORD = originalPassword;
  }
});
