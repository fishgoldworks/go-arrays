import A, {
  orderBy,
  groupBy,
  includeBy,
  excludeBy,
  type OrderRule,
  type Callback,
  type DuplicateKeyError
} from 'go-arrays';
import groupLeaf from 'go-arrays/groupBy';
import orderLeaf from 'go-arrays/src/orderBy.js';
const rows = [{ id: 1, name: 'Mina' }];
const rules: OrderRule<(typeof rows)[number], number, typeof rows>[] = [{ select: (row) => row.id }];
const ordered: typeof rows = orderBy(rows, rules);
const other: typeof rows = orderLeaf(rows, [{ select: (row) => row.name, compare: (a, b) => a.localeCompare(b) }]);
const groups: Map<number, typeof rows> = groupBy(rows, (row) => row.id);
const leafGroups: Map<number, typeof rows> = groupLeaf(rows, (row) => row.id);
const included: typeof rows = includeBy(rows, [1], (row) => row.id);
const excluded: typeof rows = excludeBy(rows, new Set([1]), (row) => row.id);

// @ts-expect-error ESM rejects async comparison
A.orderBy(rows, [{ select: (row) => row.id, compare: async (a, b) => a - b }]);
