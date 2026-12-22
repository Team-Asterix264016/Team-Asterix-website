import crypto from 'node:crypto';

export const MIN_AGENT_KEY_LENGTH = 32;

/**
 * Reads BLOG_AGENT_KEYS: comma-separated `name:key` pairs, one per agent.
 * The name labels the agent's posts and alerts. Listing a name twice accepts
 * both keys, so a key can be rotated without downtime.
 */
export function parseAgentKeys(value) {
    const agents = [];
    for (const entry of String(value || '').split(',')) {
        const pair = entry.trim();
        if (!pair) continue;
        const sep = pair.indexOf(':');
        const name = sep === -1 ? '' : pair.slice(0, sep).trim();
        const key = pair.slice(sep + 1).trim();
        // The entry itself is never logged: it may hold a real key.
        if (!name || name.length > 60) {
            console.warn('BLOG_AGENT_KEYS: ignored an entry that is not "name:key".');
        } else if (key.length < MIN_AGENT_KEY_LENGTH) {
            console.warn(`BLOG_AGENT_KEYS: ignored "${name}"; its key is shorter than ${MIN_AGENT_KEY_LENGTH} characters.`);
        } else {
            agents.push({ name, digest: digest(key) });
        }
    }
    return agents;
}

const digest = (text) => crypto.createHash('sha256').update(text).digest();

// Reads the key from the Authorization header only; a key in a URL ends up in logs.
export function createAgentAuth(agents) {
    return function authenticateAgent(req, res, next) {
        if (agents.length === 0) {
            return res.status(503).json({ error: 'The agent API is not set up: no BLOG_AGENT_KEYS on the server.' });
        }
        const [, key] = String(req.headers.authorization || '').match(/^Bearer\s+(\S+)\s*$/i) || [];
        if (!key) {
            return res.status(401).json({ error: 'Send your API key as "Authorization: Bearer <key>".' });
        }
        const given = digest(key);
        const agent = agents.find((a) => crypto.timingSafeEqual(a.digest, given));
        if (!agent) return res.status(401).json({ error: 'Unknown API key.' });
        req.agent = { name: agent.name };
        return next();
    };
}
