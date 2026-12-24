const test = require('node:test');
const assert = require('node:assert/strict');
const { analyzeUrl, splitLinks } = require('../assets/lens.js');

test('plain HTTPS URL has no red flags', () => {
  const r = analyzeUrl('https://example.com/path?x=1');
  assert.equal(r.ok, true);
  assert.equal(r.safe, true);
  assert.equal(r.counts.critical, 0);
  assert.equal(r.counts.warning, 0);
  assert.equal(r.parsed.hostname, 'example.com');
  assert.equal(r.parsed.path, '/path');
  assert.equal(r.parsed.query, '?x=1');
  assert.equal(r.summary, 'No red flags found');
});

test('HTTP gets a warning', () => {
  const r = analyzeUrl('http://example.com/');
  assert.ok(r.flags.some((f) => f.code === 'http'));
  assert.equal(r.safe, false);
});

test('embedded credentials are critical', () => {
  const r = analyzeUrl('https://user:pass@example.com/login');
  assert.ok(r.flags.some((f) => f.code === 'credentials'));
  assert.equal(r.parsed.username, 'user');
  assert.equal(r.parsed.password, 'pass');
});

test('IP host gets a warning', () => {
  const r = analyzeUrl('https://192.0.2.10/');
  assert.ok(r.flags.some((f) => f.code === 'ip-host'));
});

test('IPv6 host is recognized and nonstandard port is flagged', () => {
  const r = analyzeUrl('https://[::1]:8080/');
  assert.ok(r.flags.some((f) => f.code === 'ip-host'));
  assert.ok(r.flags.some((f) => f.code === 'port'));
});

test('Punycode host gets a warning', () => {
  const r = analyzeUrl('https://xn--pypal-4ve.com/');
  assert.ok(r.flags.some((f) => f.code === 'punycode'));
});

test('mixed-script host is a critical homoglyph', () => {
  const r = analyzeUrl('https://аpple.com/');
  assert.equal(r.ok, true);
  assert.ok(r.flags.some((f) => f.code === 'homoglyph'));
  assert.ok(r.counts.critical >= 1);
});

test('nonstandard port gets a warning', () => {
  const r = analyzeUrl('https://example.com:8080/');
  assert.ok(r.flags.some((f) => f.code === 'port'));
});

test('encoded traversal gets a warning', () => {
  const r = analyzeUrl('https://example.com/%00');
  assert.ok(r.flags.some((f) => f.code === 'traversal'));
});

test('redirect parameter pointing elsewhere gets a warning', () => {
  const r = analyzeUrl('https://example.com/login?next=https://evil.example/');
  assert.ok(r.flags.some((f) => f.code === 'redirect'));
});

test('empty and invalid input are errors', () => {
  assert.equal(analyzeUrl('').ok, false);
  assert.equal(analyzeUrl('not a url with spaces').ok, false);
});

test('splitLinks handles newlines and blank lines', () => {
  assert.deepEqual(splitLinks(' a \n\n b \r\n '), ['a', 'b']);
  assert.deepEqual(splitLinks(''), []);
  assert.deepEqual(splitLinks('  https://example.com  '), ['https://example.com']);
});

test('non-web scheme is critical', () => {
  const r = analyzeUrl('ftp://example.com/file.txt');
  assert.ok(r.flags.some((f) => f.code === 'non-web-scheme'));
});
