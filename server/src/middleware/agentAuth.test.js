import test from 'node:test';
import assert from 'node:assert/strict';
import { createAgentAuth, parseAgentKeys } from './agentAuth.js';

const KEY = 'k'.repeat(32);

function call(auth, authorization) {
    const req = { headers: { authorization } };
    const result = { status: 200, agent: undefined };
    const res = { status(code) { result.status = code; return this; }, json() { return this; } };
    auth(req, res, () => { result.agent = req.agent?.name; });
    return result;
}

test('only well-formed entries with long keys count', () => {
    const agents = parseAgentKeys(` writer:${KEY}, short:abc, ${KEY}, :${KEY}, `);
    assert.deepEqual(agents.map((a) => a.name), ['writer']);
});

test('a key identifies its agent, and a rotated key keeps the name', () => {
    const auth = createAgentAuth(parseAgentKeys(`writer:${KEY},writer:${'n'.repeat(32)},bot:${'b'.repeat(32)}`));
    assert.equal(call(auth, `Bearer ${KEY}`).agent, 'writer');
    assert.equal(call(auth, `Bearer ${'n'.repeat(32)}`).agent, 'writer');
    assert.equal(call(auth, `Bearer ${'b'.repeat(32)}`).agent, 'bot');
});

test('missing and unknown keys are refused, and no keys means no access', () => {
    const auth = createAgentAuth(parseAgentKeys(`writer:${KEY}`));
    assert.equal(call(auth, undefined).status, 401);
    assert.equal(call(auth, `Bearer ${KEY}x`).status, 401);
    assert.equal(call(auth, KEY).status, 401);
    assert.equal(call(createAgentAuth([]), `Bearer ${KEY}`).status, 503);
});
