import A = require('go-arrays');
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
type Expect<T extends true> = T;
declare const readonlyNumbers: readonly number[];
declare const typedNumbers: Uint8Array;
declare const mutableNumbers: number[];
// @ts-expect-error append rejects readonly arrays as mutation targets
A.append(readonlyNumbers, 1);
// @ts-expect-error append rejects typed arrays as mutation targets
A.append(typedNumbers, 1);
const appendResult = A.append(mutableNumbers, 1);

type appendReturn = Expect<Equal<typeof appendResult, number[]>>;
// @ts-expect-error appendAll rejects readonly arrays as mutation targets
A.appendAll(readonlyNumbers, [1]);
// @ts-expect-error appendAll rejects typed arrays as mutation targets
A.appendAll(typedNumbers, [1]);
const appendAllResult = A.appendAll(mutableNumbers, [1]);

type appendAllReturn = Expect<Equal<typeof appendAllResult, number[]>>;
// @ts-expect-error insert rejects readonly arrays as mutation targets
A.insert(readonlyNumbers, 0, 1);
// @ts-expect-error insert rejects typed arrays as mutation targets
A.insert(typedNumbers, 0, 1);
const insertResult = A.insert(mutableNumbers, 0, 1);

type insertReturn = Expect<Equal<typeof insertResult, number[]>>;
// @ts-expect-error insertAll rejects readonly arrays as mutation targets
A.insertAll(readonlyNumbers, 0, [1]);
// @ts-expect-error insertAll rejects typed arrays as mutation targets
A.insertAll(typedNumbers, 0, [1]);
const insertAllResult = A.insertAll(mutableNumbers, 0, [1]);

type insertAllReturn = Expect<Equal<typeof insertAllResult, number[]>>;
// @ts-expect-error fill rejects readonly arrays as mutation targets
A.fill(readonlyNumbers, 1);
// @ts-expect-error fill rejects typed arrays as mutation targets
A.fill(typedNumbers, 1);
const fillResult = A.fill(mutableNumbers, 1);

type fillReturn = Expect<Equal<typeof fillResult, number[]>>;
// @ts-expect-error reverse rejects readonly arrays as mutation targets
A.reverse(readonlyNumbers);
// @ts-expect-error reverse rejects typed arrays as mutation targets
A.reverse(typedNumbers);
const reverseResult = A.reverse(mutableNumbers);

type reverseReturn = Expect<Equal<typeof reverseResult, number[]>>;
// @ts-expect-error sort rejects readonly arrays as mutation targets
A.sort(readonlyNumbers);
// @ts-expect-error sort rejects typed arrays as mutation targets
A.sort(typedNumbers);
const sortResult = A.sort(mutableNumbers);

type sortReturn = Expect<Equal<typeof sortResult, number[]>>;
// @ts-expect-error shuffle rejects readonly arrays as mutation targets
A.shuffle(readonlyNumbers);
// @ts-expect-error shuffle rejects typed arrays as mutation targets
A.shuffle(typedNumbers);
const shuffleResult = A.shuffle(mutableNumbers);

type shuffleReturn = Expect<Equal<typeof shuffleResult, number[]>>;
// @ts-expect-error move rejects readonly arrays as mutation targets
A.move(readonlyNumbers, 0, 1);
// @ts-expect-error move rejects typed arrays as mutation targets
A.move(typedNumbers, 0, 1);
const moveResult = A.move(mutableNumbers, 0, 1);

type moveReturn = Expect<Equal<typeof moveResult, number[]>>;
// @ts-expect-error remove rejects readonly arrays as mutation targets
A.remove(readonlyNumbers, 1);
// @ts-expect-error remove rejects typed arrays as mutation targets
A.remove(typedNumbers, 1);
const removeResult = A.remove(mutableNumbers, 1);

type removeReturn = Expect<Equal<typeof removeResult, number[]>>;
// @ts-expect-error removeLast rejects readonly arrays as mutation targets
A.removeLast(readonlyNumbers, 1);
// @ts-expect-error removeLast rejects typed arrays as mutation targets
A.removeLast(typedNumbers, 1);
const removeLastResult = A.removeLast(mutableNumbers, 1);

type removeLastReturn = Expect<Equal<typeof removeLastResult, number[]>>;
// @ts-expect-error removeAll rejects readonly arrays as mutation targets
A.removeAll(readonlyNumbers, [1]);
// @ts-expect-error removeAll rejects typed arrays as mutation targets
A.removeAll(typedNumbers, [1]);
const removeAllResult = A.removeAll(mutableNumbers, [1]);

type removeAllReturn = Expect<Equal<typeof removeAllResult, number[]>>;
// @ts-expect-error removeAt rejects readonly arrays as mutation targets
A.removeAt(readonlyNumbers, [0]);
// @ts-expect-error removeAt rejects typed arrays as mutation targets
A.removeAt(typedNumbers, [0]);
const removeAtResult = A.removeAt(mutableNumbers, [0]);

type removeAtReturn = Expect<Equal<typeof removeAtResult, number[]>>;
// @ts-expect-error removeRange rejects readonly arrays as mutation targets
A.removeRange(readonlyNumbers, 0);
// @ts-expect-error removeRange rejects typed arrays as mutation targets
A.removeRange(typedNumbers, 0);
const removeRangeResult = A.removeRange(mutableNumbers, 0);

type removeRangeReturn = Expect<Equal<typeof removeRangeResult, number[]>>;
// @ts-expect-error retainAll rejects readonly arrays as mutation targets
A.retainAll(readonlyNumbers, 1);
// @ts-expect-error retainAll rejects typed arrays as mutation targets
A.retainAll(typedNumbers, 1);
const retainAllResult = A.retainAll(mutableNumbers, 1);

type retainAllReturn = Expect<Equal<typeof retainAllResult, number[]>>;
// @ts-expect-error retainRange rejects readonly arrays as mutation targets
A.retainRange(readonlyNumbers, 0);
// @ts-expect-error retainRange rejects typed arrays as mutation targets
A.retainRange(typedNumbers, 0);
const retainRangeResult = A.retainRange(mutableNumbers, 0);

type retainRangeReturn = Expect<Equal<typeof retainRangeResult, number[]>>;
// @ts-expect-error replace rejects readonly arrays as mutation targets
A.replace(readonlyNumbers, 1, 2);
// @ts-expect-error replace rejects typed arrays as mutation targets
A.replace(typedNumbers, 1, 2);
const replaceResult = A.replace(mutableNumbers, 1, 2);

type replaceReturn = Expect<Equal<typeof replaceResult, number[]>>;
// @ts-expect-error replaceAll rejects readonly arrays as mutation targets
A.replaceAll(readonlyNumbers, [1], 2);
// @ts-expect-error replaceAll rejects typed arrays as mutation targets
A.replaceAll(typedNumbers, [1], 2);
const replaceAllResult = A.replaceAll(mutableNumbers, [1], 2);

type replaceAllReturn = Expect<Equal<typeof replaceAllResult, number[]>>;
// @ts-expect-error replaceLast rejects readonly arrays as mutation targets
A.replaceLast(readonlyNumbers, 1, 2);
// @ts-expect-error replaceLast rejects typed arrays as mutation targets
A.replaceLast(typedNumbers, 1, 2);
const replaceLastResult = A.replaceLast(mutableNumbers, 1, 2);

type replaceLastReturn = Expect<Equal<typeof replaceLastResult, number[]>>;

declare const readonlyRows: readonly { id: number }[];
// @ts-expect-error setEach declares a mutable collection target
A.setEach(readonlyRows, 'id', 1);
const narrowed: ('one' | 'two')[] = [];

// @ts-expect-error append cannot widen a destination union
A.append(narrowed, 'three');
// @ts-expect-error appendAll cannot widen a destination union
A.appendAll(narrowed, ['three'] as const);
// @ts-expect-error insert cannot widen a destination union
A.insert(narrowed, 0, 'three');
// @ts-expect-error insertAll cannot widen a destination union
A.insertAll(narrowed, 0, ['three'] as const);
// @ts-expect-error fill cannot widen a destination union
A.fill(narrowed, 'three');
// @ts-expect-error replace literal replacement cannot widen destination
A.replace(narrowed, 'one', A.literal('three'));
// @ts-expect-error replace callback return cannot widen destination
A.replace(narrowed, 'one', () => 'three');
// @ts-expect-error replaceLast literal replacement cannot widen destination
A.replaceLast(narrowed, 'one', A.literal('three'));
// @ts-expect-error replaceLast callback return cannot widen destination
A.replaceLast(narrowed, 'one', () => 'three');
// @ts-expect-error replaceAll literal replacement cannot widen destination
A.replaceAll(narrowed, 'one', A.literal('three'));
// @ts-expect-error replaceAll callback return cannot widen destination
A.replaceAll(narrowed, 'one', () => 'three');

const rows = [{ id: 1, name: 'Mina', active: true }];

// @ts-expect-error missing required fields cannot be introduced by append
A.append(rows, { id: 2 });
// @ts-expect-error structural mismatch in bulk values cannot widen destination
A.insertAll(rows, 0, [{ id: 2, name: 'Tama' }]);
// @ts-expect-error function-as-data requires the right function type
A.append([() => 1], () => 'wrong');
const values = [1, 'a', null] as const;
const guard = (value: (typeof values)[number]): value is 1 => value === 1;
const matched = A.search(values, guard);
const lastMatched = A.searchLast(values, guard);
const allMatched = A.searchAll(values, guard);

type Matched = Expect<Equal<typeof matched, A.Match<1> | undefined>>;
type LastMatched = Expect<Equal<typeof lastMatched, A.Match<1> | undefined>>;
type AllMatched = Expect<Equal<typeof allMatched, A.Match<1>[]>>;
const divided = A.partition(values, guard);

type Divided = Expect<Equal<typeof divided, [1[], ('a' | null)[]]>>;
const picked = A.pick(values, [99] as const);

type Picked = Expect<Equal<typeof picked, (1 | 'a' | null | undefined)[]>>;
// @ts-expect-error out-of-range positional reads cannot be claimed always present
const certainPick: (1 | 'a' | null)[] = picked;
const asIs = A.asArray(values);

type AsIs = Expect<Equal<typeof asIs, typeof values>>;
const copied = A.toArray(values);

type Copied = Expect<Equal<typeof copied, (1 | 'a' | null)[]>>;
const iterator = A.iterator(values);
const next = iterator.next();

if (next.done) {
  const doneValue: undefined = next.value;
} else {
  const item: 1 | 'a' | null = next.value;
}

const keyed = A.groupBy(readonlyRows, function (row, index, source) {
  const thisSource: typeof readonlyRows = this;
  const arraySource: typeof readonlyRows = source;
  const numericIndex: number = index;

  return row.id;
});

type Grouped = Expect<Equal<typeof keyed, Map<number, { id: number }[]>>>;
const counts = A.countBy(readonlyRows, (row) => row.id);

type Counts = Expect<Equal<typeof counts, Map<number, number>>>;
const selected = A.includeBy(readonlyRows, new Set([1]), (row) => row.id);
const excluded = A.excludeBy(
  readonlyRows,
  (function* () {
    yield 1;
  })(),
  (row) => row.id
);

type Selected = Expect<Equal<typeof selected, { id: number }[]>>;
type Excluded = Expect<Equal<typeof excluded, { id: number }[]>>;
// @ts-expect-error primary collection inputs are not arbitrary iterables
A.groupBy(new Set([1]), (value) => value);
// @ts-expect-error primary collection inputs are not arbitrary iterables
A.includeBy(new Set([1]), [1], (value) => value);
// @ts-expect-error callbacks require an index number, not a string
A.countBy([1], (value, index: string) => value);
// @ts-expect-error nonboolean equality callback result
A.unique([1, 2], () => ({}));
// @ts-expect-error asynchronous equality is not a supported comparator
A.unique([1, 2], async (a, b) => a === b);
const ordered = A.orderBy(readonlyRows, [{ select: (row) => row.id }]);

type Ordered = Expect<Equal<typeof ordered, { id: number }[]>>;
A.orderBy(rows, [
  { select: (row) => row.name, compare: (left, right) => left.localeCompare(right) },
  { select: (row) => row.id, compare: (left, right) => left - right },
  { select: (row) => row.active }
]);
// @ts-expect-error unsupported object keys need an explicit comparator
A.orderBy(rows, [{ select: (row) => row }]);
// @ts-expect-error comparator's key type is inferred from the selector
A.orderBy(rows, [{ select: (row) => row.id, compare: (a: string, b: string) => a.localeCompare(b) }]);
// @ts-expect-error comparator result is numeric, not boolean
A.orderBy(rows, [{ select: (row) => row.id, compare: (a, b) => a === b }]);
// @ts-expect-error asynchronous comparisons are not supported
A.orderBy(rows, [{ select: (row) => row.id, compare: async (a, b) => a - b }]);
// @ts-expect-error invalid direction is not silently normalized
A.orderBy(rows, [{ select: (row) => row.id, order: 'ascending' }]);
// @ts-expect-error invalid missing placement is rejected
A.orderBy(rows, [{ select: (row) => row.id, nulls: 'bottom' }]);
const flatSource = [[[1]]];

declare const optionalZero: 0 | undefined;
const optionalFlat = A.flat(flatSource, optionalZero);

type OptionalFlat = Expect<Equal<typeof optionalFlat, (number[] | number[][])[]>>;
declare const depthUnion: 0 | 2;
const unionFlat = A.flat(flatSource, depthUnion);

type UnionFlat = Expect<Equal<typeof unionFlat, (number | number[][])[]>>;
const highFlat = A.flat(flatSource, 20);

type HighFlat = Expect<Equal<typeof highFlat, number[]>>;
const unsupportedFlat = A.flat(flatSource, 21);

type UnsupportedFlat = Expect<Equal<typeof unsupportedFlat, unknown[]>>;
// @ts-expect-error possibly default depth may still produce nested arrays
const assumedFlat: number[] = optionalFlat;
const existingParents = [{ profile: { settings: { enabled: true }, title: 'x' } }];

A.setEach(existingParents, 'profile.settings.enabled', false);
// @ts-expect-error nested known leaf type remains checked
A.setEach(existingParents, ['profile', 'settings', 'enabled'], 1);
declare const optionalParents: { profile?: { settings: { enabled: boolean }; title: string } }[];
// @ts-expect-error building a parent cannot omit required siblings at another depth
A.setEach(optionalParents, 'profile.settings.enabled', true);
A.setEach(optionalParents, 'profile', { settings: { enabled: false }, title: 'x' });
declare const dictionary: { entries: Record<string, { id: number; label: string }> }[];
// @ts-expect-error dictionary members may be absent and cannot acquire incomplete shapes
A.setEach(dictionary, ['entries', 'first', 'id'], 1);
A.setEach(dictionary, ['entries', 'first'], { id: 1, label: 'x' });
declare const uniformUnion: ({ profile: { id: number } } | { profile: { id: number; name: string } })[];
A.setEach(uniformUnion, 'profile.id', 3);
const symbolKey = Symbol('data');
const records = [{ [symbolKey]: 1, 'a.b': true, a: { b: 2 }, values: [{ text: 'x' }] }];

A.setEach(records, ['a.b'], false);
// @ts-expect-error tuple punctuation escape is not a nested path
A.setEach(records, ['a.b'], 2);
const symbolic = A.getEach(records, symbolKey, 0);

type Symbolic = Expect<Equal<typeof symbolic, number[]>>;
const bracketed = A.getEach(records, 'values[0].text', '');

type Bracketed = Expect<Equal<typeof bracketed, string[]>>;
const missing = A.getEach(records, ['a', 'b']);

type Missing = Expect<Equal<typeof missing, (number | undefined)[]>>;

declare const duplicate: A.DuplicateKeyError<symbol>;
const duplicateCode: 'GO_ARRAYS_DUPLICATE_KEY' = duplicate.code;
const duplicateKey: symbol = duplicate.key;

// @ts-expect-error collision diagnostic indexes are readonly
duplicate.index = 1;
// @ts-expect-error original collision index cannot be overwritten
duplicate.firstIndex = 1;
// @ts-expect-error diagnostic key is readonly
duplicate.key = Symbol('replacement');
