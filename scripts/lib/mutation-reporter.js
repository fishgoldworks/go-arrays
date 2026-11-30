'use strict';

const { inspect } = require('node:util');

// Use test-runner events, never user-written stdout, as mutation evidence.
module.exports = async function* mutationReporter(events) {
  for await (const { type, data } of events) {
    if (type === 'test:pass' || type === 'test:fail') {
      const error = data.details.error;

      yield JSON.stringify({
        type,
        name: data.name,
        file: data.file,
        nesting: data.nesting,
        skip: Boolean(data.skip),
        todo: Boolean(data.todo),
        failureType: error && error.failureType,
        // Node can replace a nonserializable assertion cause (for example functions
        // in actual/expected) with an inspect-only object. Match its error identity,
        // not a message elsewhere in the stream. Other failure types remain excluded.
        causeCode:
          error &&
          error.cause &&
          (error.cause.code ||
            (/^AssertionError \[ERR_ASSERTION\]:/.test(inspect(error.cause)) ? 'ERR_ASSERTION' : undefined)),
        message: error && String(error.message).slice(0, 4096)
      }) + '\n';
    } else if (type === 'test:summary') {
      yield JSON.stringify({ type, file: data.file, counts: data.counts }) + '\n';
    }
  }
};
