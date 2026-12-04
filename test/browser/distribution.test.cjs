'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { before, after, test } = require('node:test');
const { chromium, firefox, webkit } = require('playwright');
const contract = require('./contract.cjs');
const directory = process.env.GO_BROWSER_PACKAGE || path.resolve(__dirname, '../../package');
const filenames = ['go-arrays.js', 'go-arrays.min.js'];
let server;
let address;
let cdnPrefix;
let example;
let scripts;
const nativeContract = require('./native-module.cjs');

before(async () => {
  ({ cdnPrefix, example, scripts } = require('../../scripts/browser-fixture.cjs').readBrowserFixture(directory));
  server = http.createServer((request, response) => {
    if (scripts.has(request.url)) {
      response.setHeader('Content-Type', 'text/javascript');
      response.end(scripts.get(request.url));
    } else if (request.url === '/' || request.url.startsWith('/example/')) {
      response.setHeader('Content-Type', 'text/html');
      response.end(
        '<!doctype html><html><head><base href="/"></head><body>' +
          (request.url.startsWith('/example/')
            ? example.replace(cdnPrefix + 'dist/go-arrays.min.js', cdnPrefix + 'dist/' + request.url.split('/').pop())
            : '<p>one</p><p>two</p>') +
          '</body></html>'
      );
    } else if (request.url === '/index.mjs' || /^\/esm\/[A-Za-z0-9_/-]+\.mjs$/.test(request.url)) {
      const file = path.join(directory, request.url.slice(1));

      if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
        response.writeHead(404).end();

        return;
      }

      response.setHeader('Content-Type', 'text/javascript');
      response.end(fs.readFileSync(file));
    } else {
      response.writeHead(404);
      response.end();
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  address = 'http://127.0.0.1:' + server.address().port;
});
after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
});
for (const [name, engine] of Object.entries({ chromium, firefox, webkit })) {
  test(name + ': standalone bundles and documented script-tag example', async (t) => {
    const browser = await engine.launch();

    t.diagnostic(name + ' ' + browser.version());
    try {
      await t.test('native modules, DOM collections and foreign realms', async () => {
        const page = await browser.newPage();

        try {
          await page.goto(address);
          const result = await page.evaluate(nativeContract, 'esm');

          assert.equal(result.assertions, 80);
        } finally {
          await page.close();
        }
      });
      for (const filename of filenames)
        await t.test(filename, async () => {
          const page = await browser.newPage();

          try {
            const errors = [];

            page.on('pageerror', (error) => errors.push(error.message));
            await page.goto(address);
            await page.evaluate(() => {
              globalThis.module = null;
            });
            await page.addScriptTag({ url: address + '/dist/' + filename });
            assert.equal(await page.evaluate('(' + contract.toString() + ')(goArrays, document)'), true);
            assert.equal((await page.evaluate(nativeContract, 'bundle')).assertions, 20);
            assert.deepEqual(errors, []);
          } finally {
            await page.close();
          }
        });
      for (const filename of filenames)
        await t.test('README example: ' + filename, async () => {
          const page = await browser.newPage();

          try {
            const errors = [];
            const outputs = [];

            page.on('pageerror', (error) => errors.push(error.message));
            page.on('console', (message) => {
              if (message.type() === 'log') {
                outputs.push(Promise.all(message.args().map((argument) => argument.jsonValue())));
              }
            });
            const unexpected = [];

            await page.route('**/*', async (route) => {
              const url = route.request().url();

              if (url.startsWith(address + '/')) {
                return route.continue();
              }

              const relative = url.startsWith(cdnPrefix) ? '/' + url.slice(cdnPrefix.length) : '';

              if (scripts.has(relative)) {
                return route.fulfill({ contentType: 'text/javascript', body: scripts.get(relative) });
              }

              unexpected.push(url);

              return route.abort();
            });
            await page.goto(address + '/example/' + filename);
            assert.deepEqual(unexpected, [], 'Only the exact candidate CDN URLs may be requested');
            assert.deepEqual(errors, []);
            assert.deepEqual(await Promise.all(outputs), [[contract.example], [true]], 'README console results');
          } finally {
            await page.close();
          }
        });
    } finally {
      await browser.close();
    }
  });
}
