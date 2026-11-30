import A, { appendAll, insertAll, replaceAll, findAll, literal } from 'go-arrays';

const nested: number[][] = [[1]];

// @ts-expect-error an array-valued scalar is interpreted by appendAll as a list, so it must be nested
appendAll(nested, [2, 3]);
appendAll(nested, [[2, 3]]);
// @ts-expect-error an array-valued scalar is interpreted by insertAll as a list, so it must be nested
insertAll(nested, 0, [2, 3]);
insertAll(nested, 0, [[2, 3]]);

const mixed: Array<string | number[]> = ['x', [1]];

A.appendAll(mixed, 'y');
A.appendAll(mixed, [[2]]);
// @ts-expect-error direct arrays are expanded, and number is not a valid mixed element
A.appendAll(mixed, [2, 3]);

const oldHandler = () => 1;
const newHandler = () => 2;
const handlers: Array<() => number> = [oldHandler];

// @ts-expect-error callable replacement values execute as callbacks; wrap function data with literal()
A.replace(handlers, literal(oldHandler), newHandler);
// @ts-expect-error callable replacement values execute as callbacks; wrap function data with literal()
A.replaceLast(handlers, literal(oldHandler), newHandler);
// @ts-expect-error callable replacement values execute as callbacks; wrap function data with literal()
replaceAll(handlers, literal(oldHandler), newHandler);
replaceAll(handlers, literal(oldHandler), literal(newHandler));
replaceAll(handlers, literal(oldHandler), () => newHandler);

const item = [1];
const rows: number[][] = [item];

// @ts-expect-error a top-level array in multi-target APIs is an alternatives list, not array-valued data
findAll(rows, item);
findAll(rows, [item]);
findAll(rows, literal(item));
