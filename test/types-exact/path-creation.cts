import A = require('go-arrays');

type Row = { id: number };
const optional: { items?: Row[] }[] = [{}];
const nullish: { items: Row[] | null }[] = [{ items: null }];

// Valid creations retain their established API and result types.
A.setEach(optional, ['items', 0], { id: 1 });
A.setEach(optional, 'items[2]', { id: 1 });
A.setEach(optional, ['items', 999999999], { id: 1 });
A.setEach(optional, ['items', '4294967294'], { id: 1 });
A.setEach(nullish, ['items', 0], { id: 1 });
const readOnly: { items?: readonly Row[] }[] = [{}];

A.setEach(readOnly, ['items', 0], { id: 1 });
// @ts-expect-error This key constructs an object, not an array.
A.setEach(optional, ['items', -1], { id: 1 });
// @ts-expect-error This key constructs an object, not an array.
A.setEach(optional, 'items.-1', { id: 1 });
// @ts-expect-error This key constructs an object, not an array.
A.setEach(optional, ['items', '01'], { id: 1 });
// @ts-expect-error This key constructs an object, not an array.
A.setEach(optional, ['items', '1.0'], { id: 1 });
// @ts-expect-error This key constructs an object, not an array.
A.setEach(optional, ['items', '1.5'], { id: 1 });
// @ts-expect-error This key constructs an object, not an array.
A.setEach(optional, ['items', '+1'], { id: 1 });
// @ts-expect-error This key constructs an object, not an array.
A.setEach(optional, ['items', '1e2'], { id: 1 });
// @ts-expect-error This key constructs an object, not an array.
A.setEach(optional, ['items', 4294967295], { id: 1 });
// @ts-expect-error This key constructs an object, not an array.
A.setEach(optional, ['items', '4294967295'], { id: 1 });
// @ts-expect-error This key constructs an object, not an array.
A.setEach(optional, ['items', 4294967296], { id: 1 });
// @ts-expect-error This key constructs an object, not an array.
A.setEach(optional, ['items', 99999999999], { id: 1 });
// @ts-expect-error This key constructs an object, not an array.
A.setEach(optional, ['items', 1.5], { id: 1 });
// @ts-expect-error This key constructs an object, not an array.
A.setEach(optional, ['items', -0.5], { id: 1 });
declare const index: number;
// @ts-expect-error A runtime number is not proven to be a canonical array index.
A.setEach(optional, ['items', index], { id: 1 });
// @ts-expect-error Null parents have the same construction rule as optional ones.
A.setEach(nullish, ['items', -1], { id: 1 });
const augmented: { items?: Row[] & { owner: string } }[] = [{}];

// @ts-expect-error Creating an array and one element does not create owner.
A.setEach(augmented, ['items', 0], { id: 1 });
const incompatibleLength: { p?: { 0: number; length?: string } }[] = [{}];

// @ts-expect-error The generated array supplies numeric length, not string.
A.setEach(incompatibleLength, ['p', 0], 1);
const incompatibleMethod: { p?: { 0: number; map?: string } }[] = [{}];

// @ts-expect-error Array.prototype.map is not a string-valued optional property.
A.setEach(incompatibleMethod, ['p', 0], 1);
const siblings: { p?: { a: number; b: number } }[] = [{}];

declare const sibling: 'a' | 'b';
// @ts-expect-error Only one member of a union path is written, not both siblings.
A.setEach(siblings, ['p', sibling], 1);
// Safe numeric-key records are still constructible as arrays.
const record: { p?: { 0: number; length?: number } }[] = [{}];

A.setEach(record, ['p', 0], 1);
const dictionary: { p?: Record<number, Row> }[] = [{}];

A.setEach(dictionary, ['p', 0], { id: 1 });
const ordinary: { p?: { age: number } }[] = [{}];

A.setEach(ordinary, 'p.age', 3);
const existing: { items: Row[] }[] = [{ items: [] }];

// Existing parents need no container construction. Negative names remain property names.
A.setEach(existing, ['items', -1], { id: 1 });
A.setEach(existing, ['items', '01'], { id: 1 });
A.setEach(existing, ['items', index], { id: 1 });
A.setEach(optional, 'items', [{ id: 1 }]);
// Widened paths explicitly retain the documented dynamic fallback.
declare const dynamic: string;
A.setEach(optional, dynamic, { id: 1 });

function checkOpenDictionaryCreation() {
  type Row = { x: number; y: string };
  const key = Symbol('record');
  const symbols: Record<symbol, Row>[] = [{}];

  // @ts-expect-error a missing symbol-indexed record needs its required sibling field
  A.setEach(symbols, [key, 'x'], 1);
  A.setEach(symbols, [key], { x: 1, y: 'ready' });
  const templates: Record<`p${string}`, Row>[] = [{}];

  // @ts-expect-error template-indexed dictionary entries may also be absent
  A.setEach(templates, 'p1.x', 1);
  A.setEach(templates, ['p1'], { x: 1, y: 'ready' });
  const numericTemplates: Record<`n${number}`, Row>[] = [{}];

  // @ts-expect-error numeric template indexes need complete initialization too
  A.setEach(numericTemplates, ['n1', 'x'], 1);
  const simple: Record<symbol, { x: number }>[] = [{}];

  A.setEach(simple, [key, 'x'], 1);
  const known: { [key]: Row }[] = [{ [key]: { x: 1, y: 'ready' } }];

  A.setEach(known, [key, 'x'], 2);
  const finite: Record<'p1' | 'p2', Row>[] = [{ p1: { x: 1, y: '' }, p2: { x: 2, y: '' } }];

  A.setEach(finite, 'p1.x', 2);
  const named: (Record<symbol, Row> & { [key]: Row })[] = [{ [key]: { x: 1, y: 'ready' } }];

  A.setEach(named, [key, 'x'], 2);
  const different = Symbol('unknown');

  // @ts-expect-error an open symbol index is not made required by a different named symbol
  A.setEach(named, [different, 'x'], 1);
}
