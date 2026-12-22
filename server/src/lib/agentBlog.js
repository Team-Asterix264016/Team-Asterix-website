import { parseBlogBody } from './blog.js';

const STRINGS = ['title', 'slug', 'excerpt', 'body', 'coverImage', 'coverAlt', 'coverPosition', 'category', 'commentsMode', 'status'];
const LISTS = ['tags', 'takeaways'];
export const AGENT_FIELDS = [...STRINGS, ...LISTS, 'authors', 'featured', 'scheduledFor'];

const STATUSES = ['draft', 'published', 'scheduled'];
const COMMENT_MODES = ['open', 'approval', 'closed'];
// A date and time with an explicit zone; without one the server would guess its own.
const ZONED_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

/* parseBlogBody quietly falls back to a default for a value it does not know,
   which suits the editor's fixed controls. An agent typing the JSON itself needs
   to hear about a misspelt field instead of publishing something else. */
function checkInput(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).length === 0) {
        return { error: 'Send a JSON object with the post fields and "Content-Type: application/json".' };
    }
    for (const key of Object.keys(input)) {
        if (!AGENT_FIELDS.includes(key)) {
            return { error: `Unknown field "${key}". Allowed: ${AGENT_FIELDS.join(', ')}.`, field: key };
        }
    }
    for (const key of STRINGS) {
        if (key in input && typeof input[key] !== 'string') return { error: `${key} must be a string.`, field: key };
    }
    for (const key of LISTS) {
        if (key in input && !(Array.isArray(input[key]) && input[key].every((v) => typeof v === 'string'))) {
            return { error: `${key} must be an array of strings.`, field: key };
        }
    }
    if ('authors' in input) {
        const valid = (a) => typeof a?.name === 'string' && a.name.trim() && (a.role === undefined || typeof a.role === 'string');
        if (!Array.isArray(input.authors) || !input.authors.length || !input.authors.every(valid)) {
            return { error: 'authors must be a non-empty array of { "name", "role" } objects; role is optional.', field: 'authors' };
        }
    }
    if ('featured' in input && typeof input.featured !== 'boolean') {
        return { error: 'featured must be true or false.', field: 'featured' };
    }
    if ('status' in input && !STATUSES.includes(input.status)) {
        return { error: `status must be one of: ${STATUSES.join(', ')}.`, field: 'status' };
    }
    if ('commentsMode' in input && !COMMENT_MODES.includes(input.commentsMode)) {
        return { error: `commentsMode must be one of: ${COMMENT_MODES.join(', ')}.`, field: 'commentsMode' };
    }
    if ('coverPosition' in input) {
        const match = input.coverPosition.match(/^(\d{1,3})% (\d{1,3})%$/);
        if (!match || match[1] > 100 || match[2] > 100) {
            return { error: 'coverPosition must look like "50% 50%" (horizontal, then vertical).', field: 'coverPosition' };
        }
    }
    if ('scheduledFor' in input && input.scheduledFor !== null) {
        const time = input.scheduledFor;
        if (typeof time !== 'string' || !ZONED_TIME.test(time) || Number.isNaN(Date.parse(time))) {
            return {
                error: 'scheduledFor must be an ISO 8601 date and time with a time zone, such as 2027-01-15T09:00:00+05:30.',
                field: 'scheduledFor'
            };
        }
    }
    return {};
}

/**
 * Validates an agent's create request, or its update when `existing` is the
 * stored post; an update keeps every field the agent left out.
 * Returns { doc, status, scheduledFor } or { error, field }.
 */
export function parseAgentPost(input, existing = null, now = new Date()) {
    const problem = checkInput(input);
    if (problem.error) return problem;

    const kept = existing ? Object.fromEntries(AGENT_FIELDS.map((key) => [key, existing[key]])) : {};
    const merged = { ...kept, ...input };
    const { doc, error, field } = parseBlogBody(merged);
    if (error) return { error, field };

    const status = merged.status || 'draft';
    if (status !== 'draft' && !doc.body) {
        return { error: 'A post needs a body before it is published or scheduled.', field: 'body' };
    }
    // Checked only when the schedule changes, so an edit racing the publish time still saves.
    if (status === 'scheduled' && ('status' in input || 'scheduledFor' in input)) {
        if (!doc.scheduledFor) {
            return { error: 'A scheduled post needs scheduledFor.', field: 'scheduledFor' };
        }
        if (doc.scheduledFor <= now) {
            return { error: 'scheduledFor is in the past. To go live now, send status "published".', field: 'scheduledFor' };
        }
    }
    return { doc, status, scheduledFor: doc.scheduledFor };
}

// Goes by the file's first bytes: the name and declared type are whatever the caller typed.
export function imageExtension(buffer) {
    const ascii = (start, end) => buffer.toString('latin1', start, end);
    if (ascii(0, 8) === '\x89PNG\r\n\x1a\n') return 'png';
    if (ascii(0, 3) === '\xff\xd8\xff') return 'jpg';
    if (/^GIF8[79]a$/.test(ascii(0, 6))) return 'gif';
    if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'webp';
    return null;
}
