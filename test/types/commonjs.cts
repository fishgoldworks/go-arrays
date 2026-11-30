import A = require('go-arrays');
import append = require('go-arrays/append');
import removeAt = require('go-arrays/src/removeAt.js');
const values = [1, 2, 3];
const readonlyValues = [1, 2, 3] as const;
const appended: number[] = append(values, 4);
const indexes: number[] = A.findAllIndexes(values, (value) => value > 1);
const strings: string[] = A.map(values, (value, index, source) => String(value + index + source.length));
const same: number[] = A.forEach(values, function (value, index, source) {
  this[index] = source[index] ?? value;
});
const count: number = A.count(values, (value) => value > 0);
const maybe: number | undefined = A.find(values, (value) => value > 0);
const match: A.Match<number> | undefined = A.searchLast(values, 2);
const selected: (number | undefined)[] = A.pick(values, [0, 99]);
const iter: IterableIterator<number> = A.iterator(values);

removeAt(values, [0, -1]);
A.removeAll(values, (value, index, source) => value === source[index]);
A.replaceAll(
  values,
  (value) => value > 0,
  (value, index, source) => value + source.length + index
);
A.unique([{ id: 1 }], (a, b) => a.id === b.id);
A.getEach([{ id: 1 }], 'id');
A.setEach([{ id: 1 }], ['meta', 0, 'flag'], true);
const converted: (1 | 2 | 3)[] = A.toArray(readonlyValues);
const preserved: typeof readonlyValues = A.asArray(readonlyValues);
const input: (number | string)[] = [1, 'two'];
const narrowed: number[] = A.filter(input, (value): value is number => typeof value === 'number');
const narrowedFind: number | undefined = A.find(input, (value): value is number => typeof value === 'number');
const narrowedAll: number[] = A.findAll(input, (value): value is number => typeof value === 'number');

// @ts-expect-error mutation targets must not be readonly
A.append(readonlyValues, 4);
// @ts-expect-error typed arrays cannot be resized
A.appendAll(new Uint8Array([1]), [2]);
// @ts-expect-error indexes must be numbers
A.removeAt(values, ['0']);
// @ts-expect-error predicate must be callable for filter
A.filter(values, 1);
// @ts-expect-error callbacks must return a compatible replacement value
A.replace(values, 1, () => 'wrong');
// @ts-expect-error property keys cannot be boolean
A.getEach([], ['id', true]);
// @ts-expect-error dynamic paths do not imply a safe return type
const unsafe: string[] = A.getEach([{ value: 1 }], 'value');
