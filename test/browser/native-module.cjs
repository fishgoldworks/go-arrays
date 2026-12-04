'use strict';

/* global document */
module.exports = async function checkNativeModule(format) {
  const A = format === 'esm' ? (await import('/index.mjs')).default : globalThis.goArrays;
  let assertions = 0;

  function check(condition, label) {
    assertions++;
    if (!condition) throw Error(label);
  }

  check(Object.keys(A).length === 60, 'root exports');
  if (format === 'esm')
    for (const name of Object.keys(A))
      check((await import('/esm/' + name + '.mjs')).default === A[name], name + ' leaf identity');

  const expression = /item/g;
  const equivalent = /item/g;

  expression.lastIndex = NaN;
  equivalent.lastIndex = NaN;
  check(A.unique([expression, expression, equivalent]).length === 1, 'NaN RegExp lastIndex');
  const sparsePath = Object.setPrototypeOf(new Array(1), null);
  const pathRows = [{ x: 1 }];
  const oldSlot = Object.getOwnPropertyDescriptor(Array.prototype, '0');
  let readRejected = false;
  let writeRejected = false;

  Object.defineProperty(Array.prototype, '0', { value: 'x', writable: true, configurable: true });
  try {
    try {
      A.getEach(pathRows, sparsePath);
    } catch (error) {
      readRejected = error instanceof TypeError;
    }

    try {
      A.setEach(pathRows, sparsePath, 2);
    } catch (error) {
      writeRejected = error instanceof TypeError;
    }
  } finally {
    if (oldSlot) Object.defineProperty(Array.prototype, '0', oldSlot);
    else delete Array.prototype[0];
  }

  check(readRejected, 'sparse read path rejected');
  check(writeRejected && pathRows[0].x === 1, 'sparse write path rejected without mutation');

  const nodes = document.querySelectorAll('p');

  check(A.toArray(nodes)[0] === nodes[0], 'real NodeList retains references');
  check(A.map(document.body.children, (element) => element.textContent).join(',') === 'one,two', 'real HTMLCollection');
  check(typeof document.all === 'undefined', 'real IsHTMLDDA host object');
  let rejected = false;

  try {
    A.toArray(document.all);
  } catch (error) {
    rejected = error instanceof TypeError;
  }

  check(rejected, 'document.all outside object/string collection contract');
  check(A.find([document.all], A.literal(document.all)) === document.all, 'document.all remains literal data');
  const frame = document.createElement('iframe');

  document.body.append(frame);
  const foreign = frame.contentWindow;
  const array = new foreign.Array(1, 2),
    other = new foreign.Array(1, 2);

  check(A.unique([array, other]).length === 1, 'foreign arrays structural');
  const record = new foreign.Object();

  check(A.unique([record, record, new foreign.Object()]).length === 2, 'foreign records opaque');
  check(A.unique([new foreign.RegExp('x'), /x/]).length === 2, 'foreign expressions opaque');
  check(A.toArray(array).join(',') === '1,2', 'foreign source conversion');
  check(A.unique([/x/g, /x/g, /x/i]).length === 2, 'native flags');
  const retained = new RegExp('x', 's');

  delete RegExp.prototype.dotAll;
  check(A.unique([retained, /x/]).length === 2, 'captured flag getter');
  const callback = Object.assign((value) => value, { call: null });

  check(A.uniqueBy([2, 2, 1], callback).join(',') === '2,1', 'callable selector');
  const records = [{}, {}];

  A.setEach(records, 'a[0].b', 4);
  check(A.getEach(records, 'a[0].b').join(',') === '4,4', 'nested paths');
  let polluted = false;

  try {
    A.setEach([{}], '__proto__.polluted', true);
  } catch (error) {
    polluted = error instanceof TypeError;
  }

  check(polluted && {}.polluted === undefined, 'prototype path rejection');
  const marker = {};

  check(A.find([marker], A.literal(marker)) === marker, 'browser registry');
  check(A.orderBy([3, 1, 2], [{ select: (value) => value }]).join(',') === '1,2,3', 'stable ordering');

  return { assertions, userAgent: navigator.userAgent, exports: Object.keys(A).length };
};
