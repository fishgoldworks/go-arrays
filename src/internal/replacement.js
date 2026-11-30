'use strict';

const { arrayLike } = require('./validate');
const { isLiteral, unwrap } = require('./literal');

/** Apply a captured match without recreating positions removed after matching. */
function applyReplacement(array, match, replacement) {
  const { index, present: presentAtMatch } = match;

  if (index < 0 || index >= arrayLike(array)) {
    return;
  }

  if (presentAtMatch && !(index in array)) {
    return;
  }

  const presentBeforeCallback = index in array;
  const current = array[index];
  const value = isLiteral(replacement)
    ? unwrap(replacement)
    : typeof replacement === 'function'
      ? Reflect.apply(replacement, array, [current, index, array])
      : replacement;

  if (index >= arrayLike(array)) {
    return;
  }

  if (presentBeforeCallback && !(index in array)) {
    return;
  }

  array[index] = value;
}

module.exports = applyReplacement;
