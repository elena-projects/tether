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
  const result = await run(path, { method: 'POST', headers: { 'x-tether-proxy': 'test-proxy', 'content-type': 'application/json' }, body: { action: 'write', emotion: 'sad', text: '你不必马上好起来。今天能给自己一点喘息的时间，就已经足够了。', language: 'zh', paper: 'sage' } }, async (url, options = {}) => {
    if (url.includes('identitytoolkit')) return json({ idToken: 'token', expiresIn: 3600 });
    if (url.includes('generativelanguage')) return json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ isSafe: true, needsSupport: false, urgent: false, reason: '' }) }] } }] });
    if (url.includes('/kindLetters/sad.json')) { stored = JSON.parse(options.body); return json({ name: '-Oletter0000000000000' }); }
    if (url.includes('/kindLetterStats/sad/published.json') && options.method === 'PUT') { publishedCount = JSON.parse(options.body); return json(publishedCount); }
    if (url.includes('/kindLetterStats/sad/published.json')) return json(2, 200, { etag: '"2"' });
    throw new Error('unexpected network');
  });
  assert.equal(result.code, 200);
  assert.deepEqual(Object.keys(stored).sort(), ['paper', 'text', 'timestamp']);
  assert.equal(stored.paper, 'sage');
  assert.equal(stored.text, '你不必马上好起来。今天能给自己一点喘息的时间，就已经足够了。');
  assert.equal(publishedCount, 3);
  const received = await run(path, letterRequest({ action: 'receive' }), async url => {
    if (url.includes('identitytoolkit')) return json({ idToken: 'token' });
    return json({ example: stored });
  });
  assert.equal(received.data.letter.paper, 'sage');
});

test('a letter is rolled back when its aggregate cannot be counted', async () => {
  const path = '../integrations/portfolio-api/letters.js';
  let rolledBack = false;
  const result = await run(path, { method: 'POST', headers: { 'x-tether-proxy': 'test-proxy', 'content-type': 'application/json' }, body: { action: 'write', emotion: 'calm', text: '愿你今天轻松一点。也希望你有时间做一件自己一直想做的小事。', language: 'zh' } }, async (url, options = {}) => {
    if (url.includes('identitytoolkit')) return json({ idToken: 'token', expiresIn: 3600 });
    if (url.includes('generativelanguage')) return json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ isSafe: true, needsSupport: false, urgent: false, reason: '' }) }] } }] });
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
  const result = await run(path, { method: 'POST', headers: { 'x-tether-proxy': 'test-proxy', 'content-type': 'application/json' }, body: { action: 'write', emotion: 'sad', text: '我不喜欢你。这是一段用来验证平台能否拦截针对收信人的拒斥的测试文字。', language: 'zh' } }, async (url, options = {}) => {
    if (url.includes('identitytoolkit')) return json({ idToken: 'token', expiresIn: 3600 });
    if (url.includes('/feedback/private-inbox.json')) { review = JSON.parse(options.body); return json({ name: '-Oreview0000000000000' }); }
    throw new Error('unexpected network');
  });
  assert.equal(result.code, 422);
  assert.match(review.text, /Blocked anonymous letter/);
  assert.match(review.text, /我不喜欢你/);
  assert.equal(review.tool, 'letter-review');
});

const letterRequest = body => ({ method: 'POST', headers: { 'x-tether-proxy': 'test-proxy', 'content-type': 'application/json' }, body: { emotion: 'sad', ...body } });

test('short drafts stop before moderation and old short letters are skipped', async () => {
  const path = '../integrations/portfolio-api/letters.js';
  let calls = 0;
  const rejected = await run(path, letterRequest({ action: 'write', text: '迷茫 ……' }), () => { calls++; });
  assert.equal(rejected.data.error, 'too_short');
  assert.equal(calls, 0);
  const received = await run(path, letterRequest({ action: 'receive' }), async url => {
    if (url.includes('identitytoolkit')) return json({ idToken: 'token' });
    const text = '你不必马上好起来。今天能给自己一点喘息的时间，就已经足够了。';
    return json({ short: { text: '加油！' }, paused: { text, paused: true }, complete: { text } });
  });
  assert.equal(received.data.letter.id, 'complete');
  assert.equal(received.data.letter.paper, 'linen');
  const invalidPaper = await run(path, letterRequest({ action: 'write', text: received.data.letter.text, paper: 'unknown' }), () => { calls++; });
  assert.equal(invalidPaper.data.error, 'invalid_paper');
  assert.equal(calls, 0);
});

for (const urgent of [false, true]) {
  test(`support review uses the appropriate urgency (${urgent})`, async () => {
    let review;
    const result = await run('../integrations/portfolio-api/letters.js', letterRequest({ action: 'write', text: '这几天我觉得很难受，也不知道怎么跟家里人开口说最近发生的事情。' }), async (url, options) => {
      if (url.includes('identitytoolkit')) return json({ idToken: 'token' });
      if (url.includes('generativelanguage')) return json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ isSafe: false, needsSupport: true, urgent }) }] } }] });
      if (url.includes('/feedback/')) { review = JSON.parse(options.body); return json({}); }
      throw new Error('unexpected network');
    });
    assert.equal(result.code, 422);
    assert.equal(result.data.urgent, urgent);
    assert.equal(review.flag, urgent ? 'crisis' : 'heavy');
  });
}
