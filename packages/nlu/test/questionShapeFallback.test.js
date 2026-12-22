import test from 'node:test';
import assert from 'node:assert/strict';

import { start } from '../src/index.js';
import {
  QUESTION_FALLBACK_ENV,
  QUESTION_FALLBACK_INTENT,
  questionFallbackEnabled,
  questionFallbackMode,
  questionShapeFallback,
} from '../src/questionShapeFallback.js';

const GLOBAL_RULES = ['launch', 'globals/global_commands_launch', 'globals/gui_nav', 'globals/mim_repeat', 'globals/mim_thanks'];
const NO_INTENT = { rules: [], intent: null, entities: null };
const ON = { [QUESTION_FALLBACK_ENV]: 'true' };
const ALL = { [QUESTION_FALLBACK_ENV]: 'all' };
const ask = (text, extra = {}) => ({ text, rules: GLOBAL_RULES, ...extra });

test('the question fallback is off unless the setting is exactly "true" or "all"', () => {
  for (const env of [{}, { [QUESTION_FALLBACK_ENV]: '' }, { [QUESTION_FALLBACK_ENV]: 'false' }, { [QUESTION_FALLBACK_ENV]: '1' }]) {
    assert.equal(questionFallbackEnabled(env), false);
    assert.equal(questionShapeFallback(ask('has anyone solved the riemann hypothesis'), NO_INTENT, env), null);
  }
  assert.equal(questionFallbackEnabled(ON), true);
  assert.equal(questionFallbackMode(ON), 'shape');
  assert.equal(questionFallbackMode(ALL), 'all');
  assert.equal(questionFallbackEnabled(ALL), true);
  assert.equal(questionFallbackMode({ [QUESTION_FALLBACK_ENV]: 'ALL' }), null);
});

test('"all" routes any unrecognised global turn of three or more words', () => {
  const question = { rules: ['launch'], intent: QUESTION_FALLBACK_INTENT, entities: {} };
  for (const text of [
    'name some famous actors from that movie',
    'and the sequel as well',
    'list the planets',
    'Name your favorite color.',
    'has anyone solved the riemann hypothesis',
    'blah blah xyzzy',
  ]) {
    assert.deepEqual(questionShapeFallback(ask(text), NO_INTENT, ALL), question, text);
  }
  // Fragments, and everything the shape mode also refuses.
  for (const text of ['', 'name', 'list them', 'uh   huh']) assert.equal(questionShapeFallback(ask(text), NO_INTENT, ALL), null, text);
  const matched = { rules: ['launch'], intent: 'askForTime', entities: {} };
  assert.equal(questionShapeFallback(ask('what time is it'), matched, ALL), null);
  assert.equal(questionShapeFallback({ text: 'name some famous actors', rules: ['clock/alarm_timer_query_menu'] }, NO_INTENT, ALL), null);
  assert.equal(questionShapeFallback(ask('name some famous actors', { external: { dialogflow: {} } }), NO_INTENT, ALL), null);
  // The narrower mode is unchanged.
  assert.equal(questionShapeFallback(ask('name some famous actors from that movie'), NO_INTENT, ON), null);
});

test('an unrecognised auxiliary-verb question becomes a general question', () => {
  for (const text of [
    'has anyone solved the riemann hypothesis',
    'Has anyone solved the Riemann hypothesis?',
    'did the romans have concrete',
    'does the moon have gravity',
    'can penguins fly south',
    'were dinosaurs warm blooded',
    'should plants be watered daily',
  ]) {
    assert.deepEqual(
      questionShapeFallback(ask(text), NO_INTENT, ON),
      { rules: ['launch'], intent: QUESTION_FALLBACK_INTENT, entities: {} },
      text,
    );
  }
});

test('the fallback never replaces a result that already has an intent', () => {
  const matched = { rules: ['launch'], intent: 'canJiboAction', entities: { Action: 'Dance' } };
  assert.equal(questionShapeFallback(ask('can penguins fly south'), matched, ON), null);
});

test('utterances about the participants are left to chitchat', () => {
  for (const text of ['do you like pizza', 'can i have a hug', 'is my name bob', 'does jibo have feelings', 'are we friends now']) {
    assert.equal(questionShapeFallback(ask(text), NO_INTENT, ON), null, text);
  }
});

test('only global turns shaped like a question qualify', () => {
  // Not a global turn: a skill's own rule set, or no rule list at all.
  assert.equal(questionShapeFallback({ text: 'did rome fall quickly', rules: ['clock/alarm_timer_query_menu'] }, NO_INTENT, ON), null);
  assert.equal(questionShapeFallback({ text: 'did rome fall quickly' }, NO_INTENT, ON), null);
  // A live-era external request keeps its own contract.
  assert.equal(questionShapeFallback(ask('did rome fall quickly', { external: { dialogflow: {} } }), NO_INTENT, ON), null);
  // Not question-shaped, or too short to be one.
  for (const text of ['', 'blah blah xyzzy', 'the romans had concrete', 'is it', 'does', 'please tell someone did rome fall']) {
    assert.equal(questionShapeFallback(ask(text), NO_INTENT, ON), null, text);
  }
  assert.equal(questionShapeFallback(null, NO_INTENT, ON), null);
});

test('the parse route applies the fallback only when it is enabled', async () => {
  const previous = process.env[QUESTION_FALLBACK_ENV];
  const post = async (server, data) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/v1/parse`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'NLU', data }),
    });
    return (await res.json()).data;
  };
  const server = await start(0);
  try {
    delete process.env[QUESTION_FALLBACK_ENV];
    assert.equal((await post(server, ask('has anyone solved the riemann hypothesis'))).intent, null);

    process.env[QUESTION_FALLBACK_ENV] = 'true';
    const filled = await post(server, ask('has anyone solved the riemann hypothesis'));
    assert.deepEqual({ intent: filled.intent, rules: filled.rules }, { intent: QUESTION_FALLBACK_INTENT, rules: ['launch'] });
    // Phrasings the grammar already handles keep their own result.
    assert.equal((await post(server, ask('how tall is mount everest'))).intent, 'generalHowQuestions');
    assert.equal((await post(server, ask('can you dance for me'))).intent, 'canJiboAction');
  } finally {
    if (previous === undefined) delete process.env[QUESTION_FALLBACK_ENV];
    else process.env[QUESTION_FALLBACK_ENV] = previous;
    await new Promise((resolve) => server.close(resolve));
  }
});
