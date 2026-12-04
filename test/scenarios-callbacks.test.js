'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');
const calls = {
  map: (a, fn) => A.map(a, fn),
  filter: (a, fn) => A.filter(a, fn),
  forEach: (a, fn) => A.forEach(a, fn),
  uniqueBy: (a, fn) => A.uniqueBy(a, fn),
  partition: (a, fn) => A.partition(a, fn),
  countBy: (a, fn) => A.countBy(a, fn),
  keyBy: (a, fn) => A.keyBy(a, fn),
  groupBy: (a, fn) => A.groupBy(a, fn),
  includeBy: (a, fn) => A.includeBy(a, [1, 2, 3], fn),
  excludeBy: (a, fn) => A.excludeBy(a, [], fn),
  orderBy: (a, fn) => A.orderBy(a, [{ select: fn }])
};

for (const [name, call] of Object.entries(calls)) {
  test(`callback lifecycle: ${name} observes filled holes and skips deleted future slots`, () => {
    const a = [1, , 3, 4],
      seen = [];

    call(a, function (value, index, source) {
      assert.equal(this, a);
      assert.equal(source, a);
      seen.push([index, value]);
      if (index === 0) {
        a[1] = 2;
        delete a[2];
        a.push(5);
      }

      return index;
    });
    assert.deepEqual(seen, [
      [0, 1],
      [1, 2],
      [3, 4]
    ]);
  });
  test(`callback lifecycle: ${name} propagates source has-trap errors unchanged`, () => {
    const error = new Error('has');
    let calls = 0;
    const source = new Proxy(
      { 0: 1, length: 1 },
      {
        has() {
          throw error;
        }
      }
    );

    assert.throws(
      () =>
        call(source, () => {
          calls++;
        }),
      (e) => e === error
    );
    assert.equal(calls, 0);
  });
  test(`callback lifecycle: ${name} does not invoke a callback after it throws`, () => {
    const error = new Error('callback');
    const seen = [];

    assert.throws(
      () =>
        call([1, 2, 3], (v, i) => {
          seen.push(i);
          if (i === 1) throw error;

          return v;
        }),
      (e) => e === error
    );
    assert.deepEqual(seen, [0, 1]);
  });
  test(`callback lifecycle: ${name} passes primitive strings as callback this and source`, () => {
    const seen = [];

    call('aba', function (v, i, source) {
      assert.equal(this, 'aba');
      assert.equal(source, 'aba');
      seen.push([v, i]);

      return i;
    });
    assert.deepEqual(seen, [
      ['a', 0],
      ['b', 1],
      ['a', 2]
    ]);
  });
  test(`callback lifecycle: ${name} reads the current value only once before callback invocation`, () => {
    const source = [1, 2];
    let reads = 0;

    Object.defineProperty(source, 0, {
      get() {
        reads++;

        return reads;
      }
    });
    const seen = [];

    call(source, (v, i) => {
      seen.push(v);

      return i;
    });
    assert.equal(reads, 1);
    assert.deepEqual(seen, [1, 2]);
  });
  test(`callback lifecycle: ${name} validates callback before any indexed value is read`, () => {
    let reads = 0;
    const source = {
      length: 1,
      get 0() {
        reads++;

        return 1;
      }
    };

    assert.throws(() => call(source, null), TypeError);
    assert.equal(reads, 0);
  });
}

for (const name of ['replace', 'replaceLast', 'replaceAll']) {
  test(`replacement lifecycle: ${name} does not invoke replacements for nonmatches`, () => {
    const a = [1, , 3];

    assert.equal(
      A[name](a, 9, () => assert.fail('called for nonmatch')),
      a
    );
    assert.deepEqual(a, [1, , 3]);
  });
  test(`replacement lifecycle: ${name} matching values and replacement values have separate phases`, () => {
    const a = [1, 2, 3],
      seen = [];

    A[name](
      a,
      (v, i) => {
        a[i] = v + 10;

        return true;
      },
      (v, i) => {
        seen.push([v, i]);

        return v * 2;
      }
    );
    const expected =
      name === 'replace'
        ? [[11, 0]]
        : name === 'replaceLast'
          ? [[13, 2]]
          : [
              [11, 0],
              [12, 1],
              [13, 2]
            ];

    assert.deepEqual(seen, expected);
  });
  test(`replacement lifecycle: ${name} validates before mutating frozen inputs for invalid bounds`, () => {
    assert.throws(() => A[name](Object.freeze([1]), 1, 2, 0.5), RangeError);
  });
}

test('replacement lifecycle: replaceAll finishes matching before invoking any replacement', () => {
  const seen = [],
    a = [1, 2, 3];

  A.replaceAll(
    a,
    (v, i) => {
      seen.push(`match-${i}`);

      return true;
    },
    (v, i) => {
      seen.push(`replace-${i}`);

      return v;
    }
  );
  assert.deepEqual(seen, ['match-0', 'match-1', 'match-2', 'replace-0', 'replace-1', 'replace-2']);
});
test('replacement lifecycle: a matching exception prevents all library replacement writes', () => {
  const failure = new Error('predicate'),
    a = [1, 2, 3];
  let replacements = 0;

  assert.throws(
    () =>
      A.replaceAll(
        a,
        (v, i) => {
          if (i === 2) throw failure;

          return true;
        },
        () => {
          replacements++;

          return 9;
        }
      ),
    (e) => e === failure
  );
  assert.deepEqual(a, [1, 2, 3]);
  assert.equal(replacements, 0);
});
test('replacement lifecycle: an error preserves completed writes without pretending to roll back', () => {
  const failure = new Error('replacement'),
    a = [1, 2, 3];

  assert.throws(
    () =>
      A.replaceAll(
        a,
        () => true,
        (v, i) => {
          if (i === 1) throw failure;

          return 9;
        }
      ),
    (e) => e === failure
  );
  assert.deepEqual(a, [9, 2, 3]);
});
for (const name of ['removeAll', 'retainAll']) {
  test(`compaction lifecycle: ${name} does not compact until every predicate has completed`, () => {
    const a = [1, 2, 3],
      seen = [];

    A[name](a, (v, i) => {
      seen.push(a.slice());

      return i === 0;
    });
    assert.deepEqual(seen, [
      [1, 2, 3],
      [1, 2, 3],
      [1, 2, 3]
    ]);
    assert.deepEqual(a, name === 'removeAll' ? [2, 3] : [1]);
  });
  test(`compaction lifecycle: ${name} surfaces match errors before library writes`, () => {
    const a = [1, 2, 3],
      failure = new Error('predicate');

    assert.throws(
      () =>
        A[name](a, (v, i) => {
          if (i === 1) throw failure;

          return true;
        }),
      (e) => e === failure
    );
    assert.deepEqual(a, [1, 2, 3]);
  });
}
