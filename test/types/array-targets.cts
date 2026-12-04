import A = require('go-arrays');

const item = [1];
const rows: number[][] = [item];

// A top-level array is the alternatives list; array-valued data must be explicit.
// @ts-expect-error bare array-valued data is ambiguous with the alternatives-list syntax
A.findAll(rows, item);
A.findAll(rows, [item]);
A.findAll(rows, A.literal(item));
