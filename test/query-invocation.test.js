'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

const first = [0, 1];
const last = [3];
const all = [0, 1, 2, 3];
const queries = [
  ['find', 2, first],
  ['findIndex', 1, first],
  ['findLast', 2, last],
  ['findLastIndex', 3, last],
  ['findAll', [2, 2], all],
  ['findAllIndexes', [1, 3], all],
  ['search', { value: 2, index: 1 }, first],
  ['searchLast', { value: 2, index: 3 }, last],
  [
    'searchAll',
    [
      { value: 2, index: 1 },
      { value: 2, index: 3 }
    ],
    all
  ],
  ['count', 2, all]
];

test('query tests use the selected runtime format', async () => {
  const esmMode = process.execArgv.some((arg) => arg.includes('esm-setup.mjs'));
  const root = process.env.ARRAYS_TEST_ROOT || path.resolve(__dirname, esmMode ? '../package' : '..');
  const file = path.join(root, esmMode ? 'esm/find.mjs' : 'src/find.js');
  const leaf = esmMode ? (await import(pathToFileURL(file).href)).default : require(file);

  assert.equal(A.find, leaf);
});

for (const [name, expected, indexes] of queries) {
  test(`${name}: invokes a predicate with a shadowed call property`, () => {
    const source = [1, 2, 3, 2];
    const seen = [];
    const predicate = Object.assign(
      function (value, index, collection) {
        seen.push([this, value, index, collection, arguments.length]);

        return value === 2;
      },
      { call: null }
    );
    let result;

    assert.doesNotThrow(() => {
      result = A[name](source, predicate);
    });
    assert.deepEqual(result, expected);
    assert.deepEqual(
      seen,
      indexes.map((index) => [source, source[index], index, source, 3])
    );
    assert.deepEqual(source, [1, 2, 3, 2]);
  });
}

// The predicate itself executes in every case. These controls distinguish direct
// invocation from trusting its mutable methods or inspecting a callable Proxy.
for (const shape of ['getter', 'redirect', 'null-prototype', 'proxy']) {
  test(`matching invokes ${shape} predicates without consulting their properties`, () => {
    const source = [1, 2, 3];
    const seen = [];
    const body = function (value, index, collection) {
      seen.push([this, value, index, collection]);

      return value > 1;
    };

    let propertyReads = 0;
    let alternateCalls = 0;
    let predicate = body;

    if (shape === 'getter') {
      Object.defineProperty(body, 'call', {
        get() {
          propertyReads++;
          throw new Error('unexpected call getter');
        }
      });
    } else if (shape === 'redirect') {
      body.call = () => {
        alternateCalls++;

        return false;
      };
    } else if (shape === 'null-prototype') {
      Object.setPrototypeOf(body, null);
    } else {
      predicate = new Proxy(body, {
        get() {
          propertyReads++;
          throw new Error('unexpected callable property read');
        },
        apply(target, receiver, args) {
          assert.equal(receiver, source);
          assert.equal(args.length, 3);

          return Reflect.apply(target, receiver, args);
        }
      });
    }

    let result;

    assert.doesNotThrow(() => {
      result = A.findAll(source, predicate);
    });
    assert.deepEqual(result, [2, 3]);
    assert.deepEqual(
      seen,
      source.map((value, index) => [source, value, index, source])
    );
    assert.equal(propertyReads, 0);
    assert.equal(alternateCalls, 0);
  });
}

for (const [name, expected] of [
  ['findAll', [1, 2, 3]],
  ['findAllIndexes', [0, 1, 2]],
  [
    'searchAll',
    [
      { value: 1, index: 0 },
      { value: 2, index: 1 },
      { value: 3, index: 2 }
    ]
  ]
]) {
  test(`${name}: callable alternatives keep receiver and short-circuit order`, () => {
    const source = [1, 2, 3];
    const seen = [];

    function alternative(label, expectedValue) {
      return Object.assign(
        function (value, index, collection) {
          seen.push([label, this === source, value, index, collection === source]);

          return value === expectedValue;
        },
        { call: undefined }
      );
    }

    let result;

    assert.doesNotThrow(() => {
      result = A[name](source, [1, alternative('two', 2), alternative('three', 3)]);
    });
    assert.deepEqual(result, expected);
    assert.deepEqual(seen, [
      ['two', true, 2, 1, true],
      ['two', true, 3, 2, true],
      ['three', true, 3, 2, true]
    ]);
  });
}

const mutators = [
  ['remove', [1, 3, 2], [0, 1]],
  ['removeLast', [1, 2, 3], [3]],
  ['removeAll', [1, 3], [0, 1, 2, 3]],
  ['retainAll', [2, 2], [0, 1, 2, 3]],
  ['replace', [1, 9, 3, 2], [0, 1]],
  ['replaceLast', [1, 2, 3, 9], [3]],
  ['replaceAll', [1, 9, 3, 9], [0, 1, 2, 3]]
];

for (const [name, expected, indexes] of mutators) {
  test(`${name}: predicate selection uses the shared direct invocation`, () => {
    const source = [1, 2, 3, 2];
    const seen = [];
    const predicate = Object.assign(
      function (value, index, collection) {
        assert.equal(this, source);
        assert.equal(collection, source);
        assert.deepEqual(source, [1, 2, 3, 2], 'selection must precede mutation');
        seen.push(index);

        return value === 2;
      },
      { call: null }
    );
    let result;

    assert.doesNotThrow(() => {
      result = name.startsWith('replace') ? A[name](source, predicate, 9) : A[name](source, predicate);
    });
    assert.equal(result, source);
    assert.deepEqual(source, expected);
    assert.deepEqual(seen, indexes);
  });
}

test('a predicate may change its call property without changing later invocation', () => {
  const source = [1, 2, 3];
  const seen = [];

  function predicate(value) {
    seen.push(value);
    predicate.call = null;

    return true;
  }

  let result;

  assert.doesNotThrow(() => {
    result = A.findAll(source, predicate);
  });
  assert.deepEqual(result, source);
  assert.deepEqual(seen, source);
});

test('ordinary bound predicates preserve their bound receiver and source arguments', () => {
  const receiver = { name: 'bound' };
  const source = [1, 2];
  const seen = [];
  const predicate = function (value, index, collection) {
    seen.push([this, value, index, collection]);

    return value === 2;
  }.bind(receiver);

  assert.equal(A.findIndex(source, predicate), 1);
  assert.deepEqual(seen, [
    [receiver, 1, 0, source],
    [receiver, 2, 1, source]
  ]);
});

test('strict predicates receive the original primitive array-like receiver', () => {
  const seen = [];

  assert.deepEqual(
    A.findAll('ab', function (value, index, collection) {
      seen.push([this, value, index, collection]);

      return true;
    }),
    ['a', 'b']
  );
  assert.deepEqual(seen, [
    ['ab', 'a', 0, 'ab'],
    ['ab', 'b', 1, 'ab']
  ]);
});

test('predicate truthiness does not await or inspect returned thenables', () => {
  const marker = Object.defineProperty({}, 'then', {
    get() {
      return assert.fail('thenable must not be inspected');
    }
  });
  const values = [0, false, '', null, undefined, NaN, marker];
  const source = values.map((_, index) => index);

  assert.deepEqual(
    A.findAllIndexes(source, (_, index) => values[index]),
    [6]
  );
  assert.equal(
    A.count(source, (_, index) => values[index]),
    1
  );
});

test('literal callable data is not inspected or invoked in mixed alternatives', () => {
  const value = new Proxy(
    function () {
      assert.fail('literal must not be called');
    },
    {
      get() {
        assert.fail('literal callable properties must not be read');
      },
      apply() {
        assert.fail('literal apply trap must not run');
      }
    }
  );

  assert.equal(A.find([value], A.literal(value)), value);
  assert.equal(A.count([value, 2], A.literal(value)), 1);
  assert.deepEqual(A.findAll([value, 2], [A.literal(value), (entry) => entry === 2]), [value, 2]);
});

test('predicate exceptions including falsy throws stop selection without mutation', () => {
  for (const failure of [undefined, null, false, 0, '', new Error('predicate failure')]) {
    const source = [1, 2, 3];
    const seen = [];
    let caught = false;

    try {
      A.replaceAll(
        source,
        (value) => {
          seen.push(value);
          if (value === 2) throw failure;

          return true;
        },
        9
      );
    } catch (error) {
      caught = true;
      assert.equal(error, failure);
    }

    assert.equal(caught, true);
    assert.deepEqual(seen, [1, 2]);
    assert.deepEqual(source, [1, 2, 3]);
  }
});

test('revoked predicate invocation still throws while empty selections remain value-free', () => {
  const { proxy, revoke } = Proxy.revocable(function () {
    return true;
  }, {});

  revoke();
  assert.throws(() => A.count([1], proxy), TypeError);
  assert.throws(() => A.find([1], proxy), TypeError);
  assert.equal(A.count([], proxy), 0);
  assert.equal(A.find([], proxy), undefined);
  assert.deepEqual(A.searchAll([1], []), []);
});
