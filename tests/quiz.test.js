const test = require('node:test');
const assert = require('node:assert/strict');
const { questions } = require('../assets/quiz-data.js');

test('quiz data is structurally valid', () => {
  assert.ok(questions.length >= 8, 'expected a reasonable number of questions');
  for (const q of questions) {
    assert.ok(q.id && q.id.length > 0, 'question missing id');
    assert.ok(q.prompt && q.prompt.length > 10, 'question prompt too short');
    assert.ok(Array.isArray(q.options) && q.options.length >= 2, 'question needs at least two options');
    assert.ok(q.answer >= 0 && q.answer < q.options.length, 'answer index out of range');
    assert.ok(q.explanation && q.explanation.length > 20, 'question missing explanation');
  }
});

test('every option is non-empty', () => {
  for (const q of questions) {
    for (const option of q.options) {
      assert.ok(option && option.trim().length > 0, 'empty option found');
    }
  }
});
