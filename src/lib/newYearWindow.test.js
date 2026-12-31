import test from 'node:test';
import assert from 'node:assert/strict';
import { isNewYearWindow } from './newYearWindow.js';

const at = (iso) => isNewYearWindow(Date.parse(iso));

test('opens at midnight IST on 1 January 2027 and closes after 7 January', () => {
    assert.equal(at('2026-12-31T23:59:59+05:30'), false);
    assert.equal(at('2027-01-01T00:00:00+05:30'), true);
    assert.equal(at('2027-01-07T23:59:59+05:30'), true);
    assert.equal(at('2027-01-08T00:00:00+05:30'), false);
});
