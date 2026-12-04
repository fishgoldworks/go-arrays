'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require(process.env.ARRAYS_TEST_ROOT || '..');

// These assertions pin observable contracts before hot-path refactoring; none use timings.
for (const name of ['findAll', 'findAllIndexes', 'searchAll', 'removeAll', 'retainAll', 'replaceAll']) {
  test(`performance contracts: ${name} large literal alternatives preserve strict matches`, () => {
    const obj = {},
      fn = () => true;
    const values = [NaN, undefined, null, -0, 0, false, '', obj, fn, 13, 1n, '13'];
    const input = values.concat(values, values);

    delete input[1];
    const targets = Array.from({ length: 32 }, (_, i) => i).concat([NaN, null, undefined, obj, 1n]);
    const indexes = [];

    for (let i = 0; i < input.length; i++) if (i in input && targets.some((t) => t === input[i])) indexes.push(i);
    const source = input.slice();
    const result = name === 'replaceAll' ? A[name](source, targets, 'REPLACED') : A[name](source, targets);

    if (name === 'findAllIndexes') assert.deepEqual(result, indexes);
    else if (name === 'findAll')
      assert.deepEqual(
        result,
        indexes.map((i) => input[i])
      );
    else if (name === 'searchAll')
      assert.deepEqual(
        result,
        indexes.map((i) => ({ value: input[i], index: i }))
      );
    else if (name === 'replaceAll') {
      const expected = input.slice();

      for (const i of indexes) expected[i] = 'REPLACED';
      assert.deepEqual(result, expected);
    } else {
      const selected = new Set(indexes),
        expected = [];

      for (let i = 0; i < input.length; i++)
        if (selected.has(i) === (name === 'retainAll')) {
          const j = expected.length;

          expected.length++;
          if (i in input) expected[j] = input[i];
        }

      assert.deepEqual(result, expected);
    }
  });
}

for (const targetCount of [0, 1, 7, 8, 15, 16, 17, 64, 1024]) {
  test(`performance contracts: literal alternative boundary size ${targetCount}`, () => {
    const targets = Array.from({ length: targetCount }, (_, i) => i * 3);
    const input = Array.from({ length: 128 }, (_, i) => i);

    assert.deepEqual(
      A.findAll(input, targets),
      input.filter((v) => targets.some((t) => t === v))
    );
    assert.deepEqual(
      A.findAll(input, targets, -20),
      input.slice(-20).filter((v) => targets.some((t) => t === v))
    );
  });
}

test('performance contracts: large matching snapshots alternatives before source getters', () => {
  const targets = Array.from({ length: 64 }, (_, i) => i);
  const input = {
    length: 64,
    get 0() {
      targets.fill(1000);

      return 1;
    },
    1: 1000
  };

  assert.deepEqual(A.findAll(input, targets), [1]);
});
test('performance contracts: large targets retain predicate short-circuit and argument order', () => {
  const calls = [];
  const input = Array.from({ length: 80 }, (_, i) => i);
  const predicate = function (v, i, a) {
    assert.equal(this, input);
    assert.equal(a, input);
    calls.push(i);

    return v % 2 === 0;
  };

  const targets = Array.from({ length: 32 }, (_, i) => i).concat([predicate]);

  assert.deepEqual(
    A.findAll(input, targets),
    input.filter((v) => v < 32 || v % 2 === 0)
  );
  assert.deepEqual(
    calls,
    Array.from({ length: 48 }, (_, i) => i + 32)
  );
});
test('performance contracts: sparse alternatives do not invent undefined targets', () => {
  // Holes in the snapshotted alternatives must not become undefined targets.
  const targets = new Array(32);

  targets[31] = 7;
  assert.deepEqual(A.findAll([undefined, 7, 1].concat(new Array(80).fill(-1)), targets), [7]);
});
test('performance contracts: wrapped arrays/functions in alternatives remain literal', () => {
  const value = [1],
    fn = () => {
      throw Error('must not invoke');
    };

  const targets = Array.from({ length: 32 }, (_, i) => i).concat([A.literal(value), A.literal(fn)]);

  assert.deepEqual(A.findAll([value, fn, [1], 33].concat(new Array(80).fill(-1)), targets), [value, fn]);
});
for (const name of ['removeAll', 'retainAll']) {
  for (const mutation of ['grow', 'shrink']) {
    test(`performance contracts: ${name} ${mutation} during selection preserves its two phases`, () => {
      const values = [0, 1, 2, 3];
      const seen = [];
      const result = A[name](values, (v, i, a) => {
        seen.push([v, i]);
        if (i === 0) {
          if (mutation === 'grow') a.push(4, 5);
          else a.length = 2;
        }

        return i % 2 === 0;
      });

      assert.equal(result, values);
      assert.deepEqual(
        seen,
        mutation === 'grow'
          ? [
              [0, 0],
              [1, 1],
              [2, 2],
              [3, 3]
            ]
          : [
              [0, 0],
              [1, 1],
              [undefined, 2],
              [undefined, 3]
            ]
      );
      assert.deepEqual(
        result,
        name === 'retainAll' ? (mutation === 'grow' ? [0, 2] : [0]) : mutation === 'grow' ? [1, 3, 4, 5] : [1]
      );
    });
  }

  test(`performance contracts: ${name} does not write before matching completes`, () => {
    const values = [0, 1, 2];
    const sentinel = new Error('stop');

    assert.throws(
      () =>
        A[name](values, (v, i) => {
          if (i === 2) throw sentinel;

          return true;
        }),
      (e) => e === sentinel
    );
    assert.deepEqual(values, [0, 1, 2]);
  });
}

for (const depth of [0, 1, 2, Infinity]) {
  test(`performance contracts: flat depth ${depth} snapshots nested lengths and reads once`, () => {
    const seen = [];
    const child = [1, 2];

    Object.defineProperty(child, 0, {
      get() {
        seen.push('child');
        child.push(3);

        return 1;
      }
    });
    const input = {
      length: 2,
      get 0() {
        seen.push('root');

        return child;
      },
      1: 4
    };
    const result = A.flat(input, depth);

    if (depth === 0) {
      assert.deepEqual(result, [child, 4]);
      assert.deepEqual(seen, ['root']);
    } else {
      assert.deepEqual(result, [1, 2, 4]);
      assert.deepEqual(seen, ['root', 'child']);
    }
  });
}

test('performance contracts: shallow flat observes source and child proxy access order', () => {
  const trace = [];
  const child = new Proxy([1, , 3], {
    get(t, k, r) {
      trace.push(`child:get:${String(k)}`);

      return Reflect.get(t, k, r);
    },
    has(t, k) {
      trace.push(`child:has:${String(k)}`);

      return Reflect.has(t, k);
    }
  });
  const root = new Proxy([child, 4], {
    get(t, k, r) {
      trace.push(`root:get:${String(k)}`);

      return Reflect.get(t, k, r);
    },
    has(t, k) {
      trace.push(`root:has:${String(k)}`);

      return Reflect.has(t, k);
    }
  });

  assert.deepEqual(A.flat(root), [1, 3, 4]);
  assert.deepEqual(trace, [
    'root:get:length',
    'root:has:0',
    'root:get:0',
    'child:get:length',
    'child:has:0',
    'child:get:0',
    'child:has:1',
    'child:has:2',
    'child:get:2',
    'root:has:1',
    'root:get:1'
  ]);
});
test('performance contracts: unique reads all sibling values before nested comparisons', () => {
  const trace = [];
  const left = {
    get a() {
      trace.push('L:a');

      return {
        get x() {
          trace.push('L:x');

          return 1;
        }
      };
    },
    get b() {
      trace.push('L:b');

      return 2;
    }
  };
  const right = {
    get a() {
      trace.push('R:a');

      return {
        get x() {
          trace.push('R:x');

          return 1;
        }
      };
    },
    get b() {
      trace.push('R:b');

      return 2;
    }
  };
  const result = A.unique([left, right]);

  assert.equal(result.length, 1);
  assert.equal(result[0], left);
  assert.deepEqual(trace, ['L:a', 'R:a', 'L:b', 'R:b', 'L:x', 'R:x']);
});
test('performance contracts: unique distinguishes root/descendant alias topology', () => {
  const a = {};

  a.self = a;
  const b = {};

  b.self = {};
  b.self.self = b.self;
  const c = {};

  c.self = c;
  const result = A.unique([a, b, c]);

  assert.equal(result.length, 2);
  assert.equal(result[0], a);
  assert.equal(result[1], b);
});
test('performance contracts: unique compares repeated identical references through getters', () => {
  let reads = 0;
  const a = {
    get value() {
      return ++reads;
    }
  };
  const result = A.unique([a, a]);

  assert.equal(result.length, 2);
  assert.equal(reads, 2);
});
test('performance contracts: exhausted selection ignores inherited index-array slots', () => {
  const old = Object.getOwnPropertyDescriptor(Array.prototype, '1');
  let removed, retained;

  try {
    Object.defineProperty(Array.prototype, '1', { value: 1, writable: true, configurable: true });
    removed = A.removeAll([0, 1, 2, 3], 0);
    retained = A.retainAll([0, 1, 2, 3], 0);
  } finally {
    if (old) Object.defineProperty(Array.prototype, '1', old);
    else delete Array.prototype[1];
  }

  assert.deepEqual(removed, [1, 2, 3]);
  assert.deepEqual(retained, [0]);
});
for (const name of ['findAll', 'findAllIndexes', 'searchAll']) {
  test(`performance contracts: ${name} compiled primitives preserve NaN holes and output mode`, () => {
    const symbol = Symbol('match');
    const input = [NaN, -0, 0, undefined, undefined, symbol, 1n, null, false, '8'].concat(new Array(70).fill(100000));

    delete input[3];
    const targets = Array.from({ length: 64 }, (_, i) => i).concat([NaN, undefined, symbol, 1n, null, false, '8']);
    const indexes = [1, 2, 4, 5, 6, 7, 8, 9];
    const expected =
      name === 'findAllIndexes'
        ? indexes
        : name === 'findAll'
          ? indexes.map((i) => input[i])
          : indexes.map((i) => ({ value: input[i], index: i }));

    assert.deepEqual(A[name](input, targets), expected);
  });
}

test('performance contracts: compiled literal matcher skips absent positions and reads present values once', () => {
  const trace = [];
  const targets = Array.from({ length: 64 }, (_, i) => i);
  const input = new Proxy(
    { 0: 8, 2: 99, length: 64 },
    {
      has(t, k) {
        trace.push(`has:${String(k)}`);

        return Reflect.has(t, k);
      },
      get(t, k, r) {
        trace.push(`get:${String(k)}`);

        return Reflect.get(t, k, r);
      }
    }
  );

  assert.deepEqual(A.findAll(input, targets), [8]);
  assert.deepEqual(trace, [
    'get:length',
    ...Array.from({ length: 64 }, (_, i) => (i === 0 || i === 2 ? [`has:${i}`, `get:${i}`] : [`has:${i}`])).flat()
  ]);
});
test('performance contracts: empty compiled lookup never skips source errors', () => {
  const targets = new Array(32).fill(NaN);
  const error = new Error('source');
  const input = {
    length: 64,
    get 0() {
      throw error;
    }
  };

  assert.throws(
    () => A.findAll(input, targets),
    (e) => e === error
  );
});
test('performance contracts: single target observes cooperative registry updates during reads', () => {
  const target = {};
  const registry = globalThis[Symbol.for('go-arrays.literal.registry.v1')];
  const input = {
    length: 2,
    get 0() {
      registry.set(target, 1);

      return 1;
    },
    get 1() {
      registry.set(target, 2);

      return 2;
    }
  };

  try {
    assert.deepEqual(A.findAll(input, target), [1, 2]);
  } finally {
    registry.delete(target);
  }
});
test('performance contracts: seeded cyclic graphs retain structural representatives', () => {
  function graph(seed) {
    let state = seed + 1;
    const next = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0);
    const nodes = Array.from({ length: 8 }, () => ({}));

    for (const node of nodes) {
      node.label = next() % 4;
      node.left = nodes[next() % 8];
      node.right = nodes[next() % 8];
      node.values = [next() % 3, nodes[next() % 8]];
    }

    return { seed, node: nodes[0], nodes };
  }

  for (let seed = 0; seed < 200; seed++) {
    const first = graph(seed),
      same = graph(seed),
      different = graph(seed + 1);
    const result = A.unique([first, same, different]);

    assert.equal(result.length, 2, `seed ${seed}`);
    assert.equal(result[0], first);
    assert.equal(result[1], different);
  }
});
for (const size of [0, 1, 16, 63, 64, 65, 128]) {
  test(`performance contracts: source-size lookup threshold ${size}`, () => {
    const input = Array.from({ length: size }, (_, i) => i);
    const targets = Array.from({ length: 64 }, (_, i) => i * 3);

    assert.deepEqual(
      A.findAll(input, targets),
      input.filter((v) => targets.includes(v))
    );
  });
}

for (const targetSize of [15, 16, 255, 256, 257, 1024]) {
  test(`performance contracts: lookup ratio threshold 64/${targetSize}`, () => {
    const input = Array.from({ length: 64 }, (_, i) => i);
    const targets = Array.from({ length: targetSize }, (_, i) => i * 7);

    assert.deepEqual(
      A.findAll(input, targets),
      input.filter((v) => targets.includes(v))
    );
  });
}

test('performance contracts: sparse alternatives observe inherited slots added by source getters', () => {
  const previous = Object.getOwnPropertyDescriptor(Array.prototype, '0');
  const targets = new Array(32);

  targets[31] = 7;
  const input = {
    length: 64,
    get 0() {
      Object.defineProperty(Array.prototype, '0', { value: 93, writable: true, configurable: true });

      return 93;
    },
    1: 7
  };
  let result;

  try {
    result = A.findAll(input, targets);
  } finally {
    if (previous) Object.defineProperty(Array.prototype, '0', previous);
    else delete Array.prototype[0];
  }

  assert.deepEqual(result, [93, 7]);
});
