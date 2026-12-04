'use strict';

const { integer } = require('./validate');
const toArray = require('../toArray');
const forbidden = new Set(['__proto__', 'constructor', 'prototype']);
const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

function appendKey(keys, value) {
  const index = keys.length;

  if (index in keys)
    Object.defineProperty(keys, index, { value, writable: true, enumerable: true, configurable: true });
  else keys[index] = value;
}

/** Dot paths and canonical nonnegative numeric brackets; explicit key arrays escape punctuation. */
function parse(path) {
  let keys;

  if (Array.isArray(path)) {
    keys = toArray(path);
    if (keys.length === 0) throw new TypeError('a property path cannot be empty');
    for (let i = 0; i < keys.length; i++) {
      if (!own(keys, i)) throw new TypeError('property paths cannot contain holes');
    }
  } else if (typeof path === 'symbol' || typeof path === 'number') {
    keys = [path];
  } else if (typeof path === 'string') {
    if (path === '') keys = [''];
    else {
      keys = [];
      let cursor = 0;
      const bare = () => {
        const start = cursor;

        while (cursor < path.length && !'.[]'.includes(path[cursor])) cursor++;
        if (cursor === start) throw new SyntaxError('invalid property path');
        appendKey(keys, path.slice(start, cursor));
      };

      if (path[0] !== '[') bare();
      while (cursor < path.length) {
        if (path[cursor] === '.') {
          cursor++;
          bare();
        } else if (path[cursor] === '[') {
          const end = path.indexOf(']', cursor + 1);
          const key = end < 0 ? '' : path.slice(cursor + 1, end);

          if (!/^(0|[1-9][0-9]*)$/.test(key)) throw new SyntaxError('brackets require a nonnegative integer index');
          integer(Number(key), 'path index');
          appendKey(keys, key);
          cursor = end + 1;
        } else throw new SyntaxError('invalid property path');
      }
    }
  } else throw new TypeError('path must be a string, number, symbol or nonempty key array');

  return keys.map((key) => {
    if (typeof key === 'number') key = String(integer(key, 'path key'));
    if (typeof key !== 'string' && typeof key !== 'symbol') throw new TypeError('invalid property key');
    if (forbidden.has(key)) throw new TypeError(`unsafe property path segment: ${key}`);

    return key;
  });
}

function get(object, keys, defaultValue) {
  let value = object;

  for (const key of keys) {
    if (value === null || value === undefined || !own(Object(value), key)) {
      return defaultValue;
    }

    value = value[key];
  }

  return value === undefined ? defaultValue : value;
}

function writableContainer(value) {
  if (
    value === null ||
    typeof value !== 'object' ||
    value === Object.prototype ||
    value === Array.prototype ||
    value === Function.prototype
  ) {
    throw new TypeError('path must traverse object or array values, not primitives or standard prototypes');
  }

  return value;
}

function define(object, key, value) {
  if (own(object, key)) object[key] = value;
  else Object.defineProperty(object, key, { value, writable: true, configurable: true, enumerable: true });
}

function arrayIndex(key) {
  return typeof key === 'string' && /^(0|[1-9][0-9]*)$/.test(key) && Number(key) < 0xffffffff;
}

function set(object, keys, value) {
  let current = writableContainer(object);

  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    let next = own(current, key) ? current[key] : undefined;

    if (next === null || next === undefined) {
      next = arrayIndex(keys[i + 1]) ? [] : {};
      define(current, key, next);
    }

    current = writableContainer(next);
  }

  define(current, keys[keys.length - 1], value);
}

module.exports = { parse, get, set };
