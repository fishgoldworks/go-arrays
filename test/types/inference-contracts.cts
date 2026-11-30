import A = require('go-arrays');
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
type Expect<T extends true> = T;
type State = 'open' | 'closed';
const states: State[] = ['open'];

A.append(states, 'closed');
A.appendAll(states, ['closed']);
A.insert(states, 0, 'closed');
A.insertAll(states, 0, ['closed']);
A.fill(states, 'closed');
A.replace(states, 'open', 'closed');
A.replaceLast(
  states,
  (value) => value === 'open',
  (value) => (value === 'open' ? 'closed' : 'open')
);
A.replaceAll(states, ['open'], A.literal('closed'));
// @ts-expect-error destination, not inserted data, determines the element type
A.append(states, 'invalid');
// @ts-expect-error bulk values must not widen destination
A.appendAll(states, ['invalid']);
// @ts-expect-error scalar bulk values must not widen destination
A.appendAll(states, 'invalid');
// @ts-expect-error inserted values must not widen destination
A.insert(states, 0, 'invalid');
// @ts-expect-error bulk insertion must not widen destination
A.insertAll(states, 0, ['invalid']);
// @ts-expect-error fill must not widen destination
A.fill(states, 'invalid');
// @ts-expect-error replacement must not widen destination
A.replace(states, 'open', 'invalid');
// @ts-expect-error last replacement must not widen destination
A.replaceLast(states, 'open', 'invalid');
// @ts-expect-error all replacements must not widen destination
A.replaceAll(states, ['open'], 'invalid');
// @ts-expect-error callback return must not widen destination
A.replace(states, 'open', () => 'invalid');
// @ts-expect-error literal wrapper must not widen destination
A.replaceAll(states, ['open'], A.literal('invalid'));
// @ts-expect-error match target must not widen writable type
A.replace(states, 'invalid', 'invalid');
const numeric: number[] = [];

A.replaceAll(
  numeric,
  () => true,
  // @ts-expect-error explicit callbacks cannot widen destination inference
  (value: number | string) => String(value)
);
const callbacks: (() => number)[] = [];

A.replaceAll(
  callbacks,
  A.literal(() => 1),
  A.literal(() => 2)
);
A.replaceAll(
  callbacks,
  () => true,
  // @ts-expect-error function-data replacement must preserve its return type
  A.literal(() => 'wrong')
);

function flattenOptional(depth?: 2) {
  const flattened = A.flat([[[1]]], depth);

  type Result = Expect<Equal<typeof flattened, (number | number[])[]>>;
  // @ts-expect-error undefined uses depth 1, so the result can contain arrays
  const allNumbers: number[] = flattened;
}

declare const zeroOrDefault: 0 | undefined;
const zero = A.flat([[[1]]], zeroOrDefault);

type Zero = Expect<Equal<typeof zero, (number[] | number[][])[]>>;
declare const twoOrThree: 2 | 3;
const union = A.flat([[[[1]]]], twoOrThree);

type DepthUnion = Expect<Equal<typeof union, (number | number[])[]>>;

const rows: { profile?: { age: number; name: string } }[] = [{}];

// @ts-expect-error cannot create a profile missing required sibling name
A.setEach(rows, 'profile.age', 3);
// @ts-expect-error tuple paths have the same parent-creation rule
A.setEach(rows, ['profile', 'age'], 3);
A.setEach(rows, 'profile', { age: 3, name: 'Mina' });
const nullable: { profile: { age: number; name: string } | null }[] = [{ profile: null }];

// @ts-expect-error null parents also require a complete initialization
A.setEach(nullable, 'profile.age', 3);
const simple: { profile?: { age: number; note?: string } }[] = [{}];

A.setEach(simple, 'profile.age', 3);
// @ts-expect-error required age cannot be omitted when creating profile
A.setEach(simple, 'profile.note', 'hello');
const deeper: { profile?: { details: { age: number; name: string } } }[] = [{}];

// @ts-expect-error a deep path cannot initialize required sibling fields
A.setEach(deeper, 'profile.details.age', 3);
A.setEach(deeper, 'profile.details', { age: 3, name: 'Mina' });
const existing = [{ profile: { age: 3, name: 'Mina' } }];

A.setEach(existing, 'profile.age', 4);
const arrayRows: { profiles: { age: number; name: string }[] }[] = [{ profiles: [] }];

// @ts-expect-error array elements may not exist, even if element type is nonnullable
A.setEach(arrayRows, 'profiles[0].age', 3);
A.setEach(arrayRows, 'profiles[0]', { age: 3, name: 'Mina' });
const simpleArray: { profiles: { age: number }[] }[] = [{ profiles: [] }];

A.setEach(simpleArray, 'profiles[0].age', 3);
const dictionary: { profiles: Record<string, { age: number; name: string }> }[] = [];

// @ts-expect-error dictionary entries may be absent
A.setEach(dictionary, 'profiles.alice.age', 3);
const optionalArray: { profiles?: { age: number }[] }[] = [];

A.setEach(optionalArray, 'profiles[0].age', 3);
const tuple: { profile?: [number, string] }[] = [];

// @ts-expect-error cannot initialize a required tuple by writing only its first slot
A.setEach(tuple, 'profile[0]', 1);
declare const dynamic: string;
A.setEach(rows, dynamic, 3); // Deliberately dynamic; no static path guarantee.

interface Dog {
  kind: 'dog';
  bark(): void;
}
interface Cat {
  kind: 'cat';
  meow(): void;
}
declare const animals: (Dog | Cat)[];
const parts = A.partition(animals, (animal): animal is Dog => animal.kind === 'dog');

type Parts = Expect<Equal<typeof parts, [Dog[], Cat[]]>>;

const absentOnly: { profile?: null }[] = [];

// @ts-expect-error a null-only declared parent cannot be replaced by an object
A.setEach(absentOnly, 'profile.age', 3);
const undefinedOnly: { profile?: undefined }[] = [];

// @ts-expect-error an undefined-only parent cannot be created as an object
A.setEach(undefinedOnly, 'profile.age', 3);
