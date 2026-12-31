/* The New Year 2027 opening runs from midnight IST on 1 January to the end of
   7 January. Outside that window nothing is mounted and its code is never downloaded. */
const START = Date.parse('2027-01-01T00:00:00+05:30');
const END = Date.parse('2027-01-08T00:00:00+05:30');

export const isNewYearWindow = (now = Date.now()) => now >= START && now < END;
