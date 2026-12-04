import A = require('go-arrays');
const numbers = [{ parent: 1 }];

// @ts-expect-error known primitive intermediates cannot be traversed for writes
A.setEach(numbers, 'parent.note', 'x');
// @ts-expect-error even known primitive member names are invalid write traversals
A.setEach(numbers, 'parent.toFixed', () => 'x');
const strings = [{ parent: 'text' }];

// @ts-expect-error string characters cannot be written by setEach
A.setEach(strings, ['parent', 0], 'x');
const functions = [{ parent: Object.assign(function () {}, { field: 1 }) }];

// @ts-expect-error path runtime rejects function intermediates
A.setEach(functions, 'parent.field', 2);
// @ts-expect-error path runtime rejects function roots
A.setEach([Object.assign(function () {}, { field: 1 })], 'field', 2);
declare const union: { parent: number | { field: number } }[];
// @ts-expect-error every possible container must permit traversal
A.setEach(union, 'parent.field', 2);
const functionData = [{ handler: () => 1 }];

A.setEach(functionData, 'handler', () => 2);
const unknownParent: { parent: unknown }[] = [{ parent: {} }];

A.setEach(unknownParent, 'parent.field', 2);
const dynamicRows = [{}];

A.setEach(dynamicRows, 'parent.field', 2);
const boxed = [{ parent: Object.assign(new Number(1), { field: 1 }) }];

A.setEach(boxed, 'parent.field', 2);
const optional: { parent?: { field: number } }[] = [{}];

A.setEach(optional, 'parent.field', 2);
