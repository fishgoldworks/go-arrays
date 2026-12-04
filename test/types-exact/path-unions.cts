import '../types/path-read-unions.cjs';
import A = require('go-arrays');
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
type Expect<T extends true> = T;
declare const overlap: { value: 'open'; shared: number }[] | { value: 'open' | 'closed'; shared: number }[];
// @ts-expect-error narrow destination alternative cannot accept closed
A.setEach(overlap, 'value', 'closed');
const overlapResult = A.setEach(overlap, 'shared', 1);

// @ts-expect-error returned alias must not write broad-only members into narrow destination
overlapResult.push({ value: 'closed', shared: 1 });
declare const disjoint: { value: number; shared: number }[] | { value: string; shared: number }[];
const disjointResult = A.setEach(disjoint, 'shared', 1);

// @ts-expect-error neither possible array can safely accept every member of merged element union
disjointResult.push({ value: 'x', shared: 1 });
const ordinary = [{ value: 1 }];
const legacy = A.setEach<(typeof ordinary)[number], 'value'>(ordinary, 'value', 2);

type Legacy = Expect<Equal<typeof legacy, typeof ordinary>>;

type OverlapPreserved = Expect<Equal<typeof overlapResult, typeof overlap>>;
type DisjointPreserved = Expect<Equal<typeof disjointResult, typeof disjoint>>;
