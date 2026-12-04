'use strict';

const { arrayLike } = require('./validate');
const { isLiteral, unwrap } = require('./literal');
const toArray = require('../toArray');
const { boundary, backwards } = require('./bounds');

function matches(target, value, index, array, present) {
  if (isLiteral(target)) {
    return present && value === unwrap(target);
  }

  return typeof target === 'function'
    ? Boolean(Reflect.apply(target, array, [value, index, array]))
    : present && value === target;
}

/** Compile only dense primitive alternatives; preserve observable reads otherwise. */
function literalAlternatives(alternatives) {
  const values = new Set();

  for (let i = 0; i < alternatives.length; i++) {
    if (!Object.prototype.hasOwnProperty.call(alternatives, i)) {
      return undefined;
    }

    const value = alternatives[i];

    if (typeof value === 'function' || (value !== null && typeof value === 'object')) {
      return undefined;
    }

    // Strict equality never matches NaN, even though Set membership does.
    if (value === value) values.add(value);
  }

  return values;
}

function alternativesMatcher(alternatives) {
  return (value, index, array, present) => {
    for (let i = 0; i < alternatives.length; i++) {
      if (i in alternatives && matches(alternatives[i], value, index, array, present)) {
        return true;
      }
    }

    return false;
  };
}

/** Sparse snapshots can gain or lose inherited predicates during source reads. */
function hasPredicate(alternatives) {
  for (let i = 0; i < alternatives.length; i++) {
    if (i in alternatives && typeof alternatives[i] === 'function') {
      return true;
    }
  }

  return false;
}

/** Single-target matching leaves arrays literal and functions callable. */
function matcher(target) {
  return (value, index, array, present) => matches(target, value, index, array, present);
}

function firstMatch(array, target, fromIndex, reverse = false) {
  const length = arrayLike(array);
  const start = reverse ? backwards(fromIndex, length) : boundary(fromIndex, length);
  const source = Object(array);
  const test = matcher(target);
  const readsAbsent = typeof target === 'function';
  const step = reverse ? -1 : 1;

  for (let i = start; i >= 0 && i < length; i += step) {
    const present = i in source;
    const value = present || readsAbsent ? source[i] : undefined;

    if (test(value, i, array, present)) {
      return { value, index: i, present };
    }
  }

  return undefined;
}

function first(array, target, fromIndex, reverse = false) {
  const result = firstMatch(array, target, fromIndex, reverse);

  return result === undefined ? undefined : { value: result.value, index: result.index };
}

/** Collect into own slots even when a numeric prototype property is inherited. */
function appendResult(result, value) {
  const index = result.length;

  if (index in result) {
    Object.defineProperty(result, index, { value, writable: true, enumerable: true, configurable: true });
  } else result[index] = value;
}

/** mode: 'index', 'value', 'record', or internal 'state'. */
function collect(array, target, fromIndex, mode) {
  const length = arrayLike(array);
  const start = boundary(fromIndex, length);
  const source = Object(array);
  let test;
  let alternatives;
  let readsAbsent = false;

  if (Array.isArray(target)) {
    alternatives = toArray(target);
    // Avoid paying for a hash table on tiny scans or disproportionately large
    // target lists; those can often finish with just a few comparisons.
    const remaining = length - start;

    if (remaining >= 64 && alternatives.length >= 16 && alternatives.length <= remaining * 4) {
      const lookup = literalAlternatives(alternatives);

      if (lookup) {
        return collectLiterals(source, start, length, mode, lookup);
      }
    }

    test = alternativesMatcher(alternatives);
  } else {
    test = matcher(target);
    readsAbsent = typeof target === 'function';
  }

  const result = [];

  for (let i = start; i < length; i++) {
    const present = i in source;
    const value =
      present || readsAbsent || (alternatives !== undefined && hasPredicate(alternatives)) ? source[i] : undefined;

    if (test(value, i, array, present)) {
      appendResult(
        result,
        mode === 'index'
          ? i
          : mode === 'value'
            ? value
            : mode === 'state'
              ? { value, index: i, present }
              : { value, index: i }
      );
    }
  }

  return result;
}

/** Keep the hash lookup loop separate from callback dispatch on the ordinary path. */
function collectLiterals(source, start, length, mode, lookup) {
  const result = [];

  for (let i = start; i < length; i++) {
    const present = i in source;

    if (!present) continue;
    const value = source[i];

    if (lookup.has(value)) {
      appendResult(
        result,
        mode === 'index'
          ? i
          : mode === 'value'
            ? value
            : mode === 'state'
              ? { value, index: i, present: true }
              : { value, index: i }
      );
    }
  }

  return result;
}

function collectMatches(array, target, fromIndex) {
  return collect(array, target, fromIndex, 'state');
}

module.exports = { matches, matcher, first, firstMatch, collect, collectMatches };
