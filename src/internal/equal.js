'use strict';

const { capacity } = require('./validate');

// Private lists must create own values even when a numeric prototype slot exists.
function appendOwn(array, value) {
  const index = array.length;

  if (index in array) {
    capacity(index, 1);
    Object.defineProperty(array, index, { value, writable: true, enumerable: true, configurable: true });
  } else array.push(value);
}

const enumerable = (object, key) => Object.prototype.propertyIsEnumerable.call(object, key);
const sameValueZero = (a, b) => a === b || (a !== a && b !== b);
const regexpSource = Object.getOwnPropertyDescriptor(RegExp.prototype, 'source').get;
let regexpFlagsReadable = true;
const regexpFlagGetters = [
  ['hasIndices', 'd'],
  ['global', 'g'],
  ['ignoreCase', 'i'],
  ['multiline', 'm'],
  ['dotAll', 's'],
  ['unicode', 'u'],
  ['unicodeSets', 'v'],
  ['sticky', 'y']
].reduce((getters, [name, flag]) => {
  const descriptor = Object.getOwnPropertyDescriptor(RegExp.prototype, name);

  if (descriptor && descriptor.get) appendOwn(getters, [descriptor.get, flag]);
  else {
    // A missing getter is harmless on an engine that cannot create that flag.
    // Otherwise retained expressions may differ in state we cannot read safely.
    try {
      new RegExp('', flag);
      regexpFlagsReadable = false;
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
  }

  return getters;
}, []);

function regexpFlags(value) {
  let flags = '';

  for (const [getter, flag] of regexpFlagGetters) if (getter.call(value)) flags += flag;

  return flags;
}

/**
 * Deliberately scoped structural equality, not an arbitrary object serializer.
 * Arrays, plain records, Date and RegExp support structural comparison.
 * Other instances are opaque and compare by identity. Prototypes, enumerable
 * own string/symbol properties and cyclic/shared-reference topology matter.
 * Work is iterative so deeply nested input does not exhaust the JS call stack.
 */
function equal(left, right) {
  // Store pairs consecutively, avoiding a short-lived array for every property.
  const stack = [left, right];
  let leftToRight;
  let rightToLeft;
  let root = true;

  while (stack.length > 0) {
    const b = stack.pop();
    const a = stack.pop();

    if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') {
      if (!sameValueZero(a, b)) {
        return false;
      }

      continue;
    }

    if (!root) {
      // Most record comparisons are shallow. Allocate graph tracking only when
      // a second object pair is reached; seed the root to retain cycle topology.
      if (leftToRight === undefined) {
        leftToRight = new WeakMap();
        rightToLeft = new WeakMap();
        leftToRight.set(left, right);
        rightToLeft.set(right, left);
      }

      if (leftToRight.has(a) || rightToLeft.has(b)) {
        if (leftToRight.get(a) !== b || rightToLeft.get(b) !== a) {
          return false;
        }

        continue;
      }
    }

    const prototype = Object.getPrototypeOf(a);

    if (prototype !== Object.getPrototypeOf(b)) {
      return false;
    }

    const array = Array.isArray(a);

    if (array !== Array.isArray(b)) {
      return false;
    }

    if (array) {
      if (a.length !== b.length) {
        return false;
      }
    } else if (prototype === Date.prototype) {
      if (!sameValueZero(Date.prototype.getTime.call(a), Date.prototype.getTime.call(b))) {
        return false;
      }
    } else if (prototype === RegExp.prototype) {
      if (!regexpFlagsReadable) {
        if (a !== b) {
          return false;
        }

        continue;
      }

      if (
        regexpSource.call(a) !== regexpSource.call(b) ||
        regexpFlags(a) !== regexpFlags(b) ||
        !sameValueZero(a.lastIndex, b.lastIndex)
      ) {
        return false;
      }
    } else if (prototype !== null && prototype !== Object.prototype) {
      if (a !== b) {
        return false;
      }

      continue;
    }

    if (root) root = false;
    else {
      leftToRight.set(a, b);
      rightToLeft.set(b, a);
    }

    const keys = Reflect.ownKeys(a).filter((key) => enumerable(a, key));
    const otherKeys = Reflect.ownKeys(b).filter((key) => enumerable(b, key));

    if (keys.length !== otherKeys.length) {
      return false;
    }

    for (const key of keys) {
      if (!enumerable(b, key)) {
        return false;
      }

      const leftValue = a[key];
      const rightValue = b[key];

      appendOwn(stack, leftValue);
      appendOwn(stack, rightValue);
    }
  }

  return true;
}

module.exports = equal;
