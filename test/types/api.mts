import A, {
  uniqueBy,
  chunk,
  partition,
  countBy,
  keyBy,
  move,
  literal,
  getEach,
  setEach,
  searchAll,
  flat,
  type Literal,
  type KeyByOptions,
  type Match
} from 'go-arrays';
import literalLeaf from 'go-arrays/literal';
const data = [{ id: 1 }];
const keys: Map<number, (typeof data)[number]> = keyBy(data, (value) => value.id);
const counts: Map<number, number> = countBy(data, (value) => value.id);
const unique: typeof data = uniqueBy(data, (value) => value.id);
const batches: number[][] = chunk([1, 2], 1);
const groups: [number[], number[]] = partition([1, 2], (value) => value > 1);
const same: number[] = move([1, 2], 0, 1);
const wrapped: Literal<number> = literal(1);
const leafWrapped: Literal<number> = literalLeaf(1);
const options: KeyByOptions = { duplicates: 'first' };
const ids: number[] = getEach(data, 'id', 0);

setEach(data, 'id', 2);
// @ts-expect-error ESM setEach must not allow an invalid known-property value
setEach(data, 'id', 'wrong');
const mixed: (string | number)[] = [];
const matches: Match<number>[] = searchAll(mixed, (x): x is number => typeof x === 'number');
const flattened: number[] = flat([[1]]);

A.find(
  [() => 1],
  literal(() => 1)
);
// @ts-expect-error ESM comparator rejects promises as well
A.unique([1], async () => true);
