import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AGENT_FIELDS, imageExtension, parseAgentPost } from './agentBlog.js';

const NOW = new Date('2026-12-22T10:00:00Z');
const field = (input, existing) => parseAgentPost(input, existing, NOW).field;

test('a title alone makes a draft', () => {
    const { doc, status, error } = parseAgentPost({ title: 'Hello Track' }, null, NOW);
    assert.equal(error, undefined);
    assert.equal(status, 'draft');
    assert.equal(doc.slug, 'hello-track');
    assert.equal(doc.author, 'Team Asterix');
});

test('misspelt fields and wrong types are named, not ignored', () => {
    assert.equal(field({ title: 'T', summary: 'x' }), 'summary');
    assert.equal(field({ title: 5 }), 'title');
    assert.equal(field({ title: 'T', tags: 'a, b' }), 'tags');
    assert.equal(field({ title: 'T', authors: [{ role: 'Lead' }] }), 'authors');
    assert.equal(field({ title: 'T', authors: [null] }), 'authors');
    assert.equal(field({ title: 'T', featured: 'yes' }), 'featured');
    assert.equal(field({ title: 'T', status: 'live' }), 'status');
    assert.equal(field({ title: 'T', commentsMode: 'off' }), 'commentsMode');
    assert.equal(field({ title: 'T', coverPosition: '120% 0%' }), 'coverPosition');
    for (const bad of [undefined, null, [], 'text', {}]) assert.ok(parseAgentPost(bad, null, NOW).error);
});

test('publishing and scheduling need a body', () => {
    assert.equal(field({ title: 'T', status: 'published' }), 'body');
    assert.equal(field({ title: 'T', status: 'scheduled', scheduledFor: '2027-01-01T00:00:00Z' }), 'body');
});

test('a schedule needs a future time with a zone', () => {
    const post = { title: 'T', body: 'B', status: 'scheduled' };
    assert.equal(field(post), 'scheduledFor');
    assert.equal(field({ ...post, scheduledFor: '2027-01-01T09:00:00' }), 'scheduledFor');
    assert.equal(field({ ...post, scheduledFor: '2026-12-22T09:59:00Z' }), 'scheduledFor');
    const ok = parseAgentPost({ ...post, scheduledFor: '2027-01-01T09:00:00+05:30' }, null, NOW);
    assert.equal(ok.scheduledFor.toISOString(), '2027-01-01T03:30:00.000Z');
});

test('an update keeps the fields it does not mention', () => {
    const existing = {
        title: 'Old', slug: 'old', body: 'Body', tags: ['a'], takeaways: ['p'], featured: true,
        authors: [{ name: 'Asha', role: 'Lead' }], commentsMode: 'closed', status: 'published', scheduledFor: null
    };
    const { doc, status } = parseAgentPost({ title: 'New' }, existing, NOW);
    assert.equal(doc.title, 'New');
    assert.equal(doc.slug, 'old');
    assert.deepEqual(doc.tags, ['a']);
    assert.deepEqual(doc.authors, [{ name: 'Asha', role: 'Lead' }]);
    assert.equal(doc.featured, true);
    assert.equal(doc.commentsMode, 'closed');
    assert.equal(status, 'published');
});

test('images are recognised by content', () => {
    assert.equal(imageExtension(Buffer.from('89504e470d0a1a0a', 'hex')), 'png');
    assert.equal(imageExtension(Buffer.from('ffd8ffe0', 'hex')), 'jpg');
    assert.equal(imageExtension(Buffer.from('RIFF0000WEBP')), 'webp');
    assert.equal(imageExtension(Buffer.from('GIF89a')), 'gif');
    assert.equal(imageExtension(Buffer.from('<svg onload="x">')), null);
});

test('the agent reference documents every field', () => {
    const guide = readFileSync(new URL('../../../public/blog-agent-api.md', import.meta.url), 'utf8');
    for (const name of AGENT_FIELDS) assert.ok(guide.includes(`\n| \`${name}\` |`), `${name} is missing`);
});
