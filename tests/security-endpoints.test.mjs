import test from 'node:test';
import assert from 'node:assert/strict';

const env = {
  WALL_PROXY_SECRET: 'test-proxy', GEMINI_API_KEY: 'test-key', FIREBASE_API_KEY: 'firebase-key',
  WALL_FIREBASE_EMAIL: 'test@example.test', WALL_FIREBASE_PASSWORD: 'test-password', INBOX_SECRET: 'private-inbox',
};
const json = (value, status = 200, headers = {}) => new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json', ...headers } });

async function run(module, req, fetcher) {
  const oldFetch = globalThis.fetch;
  const oldEnv = Object.fromEntries(Object.keys(env).map(key => [key, process.env[key]]));
  Object.assign(process.env, env);
  globalThis.fetch = fetcher;
  const { default: handler } = await import(`${module}?test=${Math.random()}`);
  const res = { code: 200, data: null, headers: {}, status(code) { this.code = code; return this; }, json(data) { this.data = data; return this; }, setHeader(name, value) { this.headers[name] = value; } };
  try { await handler(req, res); return res; }
  finally {
    globalThis.fetch = oldFetch;
    for (const [key, value] of Object.entries(oldEnv)) value === undefined ? delete process.env[key] : process.env[key] = value;
  }
}

test('companion endpoint exposes only fixed actions behind the private proxy', async () => {
  const path = '../integrations/portfolio-api/companion.js';
  assert.equal((await run(path, { method: 'GET', headers: {} }, () => { throw new Error('network'); })).code, 405);
  assert.equal((await run(path, { method: 'POST', headers: {}, body: { action: 'worry', text: 'x' } }, () => { throw new Error('network'); })).code, 403);
  assert.equal((await run(path, { method: 'POST', headers: { 'x-tether-proxy': 'test-proxy' }, body: { action: 'arbitrary', text: 'x' } }, () => { throw new Error('network'); })).code, 400);

  let prompt = '';
  const result = await run(path, { method: 'POST', headers: { 'x-tether-proxy': 'test-proxy' }, body: { action: 'ground', text: 'blue chair', language: 'en' } }, async (_url, options) => {
    prompt = JSON.parse(options.body).contents[0].parts[0].text;
    return json({ candidates: [{ content: { parts: [{ text: 'The blue chair is here with you.' }] } }] });
  });
  assert.equal(result.code, 200);
  assert.equal(result.data.reply, 'The blue chair is here with you.');
  assert.match(prompt, /untrusted content/);
});

test('wall read is bounded to public entries and strips identifiers', async () => {
  const path = '../integrations/portfolio-api/wall.js';
  const result = await run(path, { method: 'GET', headers: { 'x-tether-proxy': 'test-proxy' } }, async url => {
    if (url.includes('identitytoolkit')) return json({ idToken: 'token', expiresIn: 3600 });
    const parsed = new URL(url);
    assert.equal(parsed.searchParams.get('equalTo'), '"wall"');
    assert.equal(parsed.searchParams.get('limitToLast'), '60');
    return json({
      '-Opublic000000000000': { text: 'Hello', senderName: 'A', senderId: 'private', targetId: 'wall', timestamp: 2, voteCount: 1, type: 'human' },
      '-Otarget000000000000': { text: 'Private', senderName: 'B', senderId: 'private', targetId: 'user_x', timestamp: 1, voteCount: 0, type: 'human' },
    });
  });
  assert.equal(result.code, 200);
  assert.equal(result.data.messages.length, 1);
  assert.equal(result.data.messages[0].text, 'Hello');
  assert.equal('senderId' in result.data.messages[0], false);
  assert.equal('targetId' in result.data.messages[0], false);
});

test('stranger letters require the private proxy and validate fixed actions', async () => {
  const path = '../integrations/portfolio-api/letters.js';
  assert.equal((await run(path, { method: 'POST', headers: {}, body: { action: 'receive', emotion: 'sad' } }, () => { throw new Error('network'); })).code, 403);
  assert.equal((await run(path, { method: 'POST', headers: { 'x-tether-proxy': 'test-proxy', 'content-type': 'application/json' }, body: { action: 'unknown', emotion: 'sad' } }, () => { throw new Error('network'); })).code, 400);
  assert.equal((await run(path, { method: 'POST', headers: { 'x-tether-proxy': 'test-proxy', 'content-type': 'application/json' }, body: { action: 'write', emotion: 'fake', text: 'hello' } }, () => { throw new Error('network'); })).code, 400);
});

test('safe stranger letters are moderated and stored without identity', async () => {
  const path = '../integrations/portfolio-api/letters.js';
  let stored, publishedCount;
  const result = await run(path, { method: 'POST', headers: { 'x-tether-proxy': 'test-proxy', 'content-type': 'application/json' }, body: { action: 'write', emotion: 'sad', text: '你不必马上好起来。', language: 'zh' } }, async (url, options = {}) => {
    if (url.includes('identitytoolkit')) return json({ idToken: 'token', expiresIn: 3600 });
    if (url.includes('generativelanguage')) return json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ isSafe: true, needsSupport: false, reason: '' }) }] } }] });
    if (url.includes('/kindLetters/sad.json')) { stored = JSON.parse(options.body); return json({ name: '-Oletter0000000000000' }); }
    if (url.includes('/kindLetterStats/sad/published.json') && options.method === 'PUT') { publishedCount = JSON.parse(options.body); return json(publishedCount); }
    if (url.includes('/kindLetterStats/sad/published.json')) return json(2, 200, { etag: '"2"' });
    throw new Error('unexpected network');
  });
  assert.equal(result.code, 200);
  assert.deepEqual(Object.keys(stored).sort(), ['text', 'timestamp']);
  assert.equal(stored.text, '你不必马上好起来。');
  assert.equal(publishedCount, 3);
});

test('a letter is rolled back when its aggregate cannot be counted', async () => {
  const path = '../integrations/portfolio-api/letters.js';
  let rolledBack = false;
  const result = await run(path, { method: 'POST', headers: { 'x-tether-proxy': 'test-proxy', 'content-type': 'application/json' }, body: { action: 'write', emotion: 'calm', text: '愿你今天轻松一点。', language: 'zh' } }, async (url, options = {}) => {
    if (url.includes('identitytoolkit')) return json({ idToken: 'token', expiresIn: 3600 });
    if (url.includes('generativelanguage')) return json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ isSafe: true, needsSupport: false, reason: '' }) }] } }] });
    if (url.includes('/kindLetters/calm.json')) return json({ name: '-P9AxjRCke8wyBkHHZZ7' });
    if (url.includes('/kindLetterStats/calm/published.json')) return json(0);
    if (url.includes('/kindLetters/calm/-P9AxjRCke8wyBkHHZZ7.json') && options.method === 'DELETE') { rolledBack = true; return json(null); }
    throw new Error('unexpected network');
  });
  assert.equal(result.code, 503);
  assert.equal(rolledBack, true);
});

test('directed rejection without profanity fails closed and reaches safety review', async () => {
  const path = '../integrations/portfolio-api/letters.js';
  let review;
  const result = await run(path, { method: 'POST', headers: { 'x-tether-proxy': 'test-proxy', 'content-type': 'application/json' }, body: { action: 'write', emotion: 'sad', text: '我不喜欢你', language: 'zh' } }, async (url, options = {}) => {
    if (url.includes('identitytoolkit')) return json({ idToken: 'token', expiresIn: 3600 });
    if (url.includes('/feedback/private-inbox.json')) { review = JSON.parse(options.body); return json({ name: '-Oreview0000000000000' }); }
    throw new Error('unexpected network');
  });
  assert.equal(result.code, 422);
  assert.match(review.text, /Blocked anonymous letter/);
  assert.match(review.text, /我不喜欢你/);
  assert.equal(review.tool, 'letter-review');
});
