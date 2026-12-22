import test from 'node:test';
import assert from 'node:assert/strict';

import { start } from '../src/index.js';
import {
  CONVERSATION_RECALL_ENV,
  CONVERSATION_RECALL_INTENT,
  conversationRecallAsQuestion,
  conversationRecallEnabled,
} from '../src/conversationRecallRoute.js';

const GLOBAL_RULES = ['launch', 'globals/global_commands_launch', 'globals/gui_nav', 'globals/mim_repeat', 'globals/mim_thanks'];
const ON = { [CONVERSATION_RECALL_ENV]: 'true' };
const ask = (text, extra = {}) => ({ text, rules: GLOBAL_RULES, ...extra });
const QUESTION = { rules: ['launch'], intent: CONVERSATION_RECALL_INTENT, entities: {} };

test('the conversation recall route is off unless the setting is exactly "true"', () => {
  for (const env of [{}, { [CONVERSATION_RECALL_ENV]: '' }, { [CONVERSATION_RECALL_ENV]: 'false' }, { [CONVERSATION_RECALL_ENV]: '1' }]) {
    assert.equal(conversationRecallEnabled(env), false);
    assert.equal(conversationRecallAsQuestion(ask('what was the joke that you first told me'), env), null);
  }
  assert.equal(conversationRecallEnabled(ON), true);
});

test('questions about the conversation become a general question', () => {
  for (const text of [
    'what was the joke that you first told me',
    'What was the first thing I asked you?',
    'what did i ask you earlier',
    'what did you tell me about volcanoes',
    'what was your last answer',
    'what were we talking about',
    'do you remember what we talked about',
    'remind me what you said about the weather',
    'you told me a joke earlier what was it',
    'hey jibo which movie did we talk about',
  ]) {
    assert.deepEqual(conversationRecallAsQuestion(ask(text), ON), QUESTION, text);
  }
});

test('repeat requests, statements and unrelated questions are left alone', () => {
  for (const text of [
    'what did you say',
    'what did you just say',
    'repeat that',
    'can you say that again',
    'tell me a joke',
    'tell me that joke again',
    'i said turn it off',
    'what time is it',
    'what is the first planet',
    'who was the first president',
    'what was that',
    '',
  ]) {
    assert.equal(conversationRecallAsQuestion(ask(text), ON), null, text);
  }
});

test('only global, non-external requests with text qualify', () => {
  const text = 'what was the joke that you first told me';
  assert.equal(conversationRecallAsQuestion({ text, rules: ['clock/alarm_timer_query_menu'] }, ON), null);
  assert.equal(conversationRecallAsQuestion({ text }, ON), null);
  assert.equal(conversationRecallAsQuestion(ask(text, { external: { dialogflow: {} } }), ON), null);
  assert.equal(conversationRecallAsQuestion({ rules: GLOBAL_RULES }, ON), null);
  assert.equal(conversationRecallAsQuestion(null, ON), null);
});

test('the parse route applies the recall route only when it is enabled', async () => {
  const previous = process.env[CONVERSATION_RECALL_ENV];
  const post = async (server, data) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/v1/parse`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'NLU', data }),
    });
    return (await res.json()).data;
  };
  const server = await start(0);
  try {
    delete process.env[CONVERSATION_RECALL_ENV];
    assert.equal((await post(server, ask('what was the joke that you first told me'))).intent, 'requestTellAboutThing');

    process.env[CONVERSATION_RECALL_ENV] = 'true';
    const routed = await post(server, ask('what was the joke that you first told me'));
    assert.deepEqual({ intent: routed.intent, rules: routed.rules }, { intent: CONVERSATION_RECALL_INTENT, rules: ['launch'] });
    // The robot's own repeat and joke requests are untouched.
    assert.equal((await post(server, ask('what did you say'))).intent, 'requestRepeat');
    assert.equal((await post(server, ask('tell me a joke'))).intent, 'requestTellJiboContent');
  } finally {
    if (previous === undefined) delete process.env[CONVERSATION_RECALL_ENV];
    else process.env[CONVERSATION_RECALL_ENV] = previous;
    await new Promise((resolve) => server.close(resolve));
  }
});
