import test from 'node:test';
import assert from 'node:assert/strict';

import { start } from '../src/index.js';
import {
  VIDEO_REQUEST_ENV,
  VIDEO_REQUEST_INTENT,
  videoRequestAsQuestion,
  videoRequestsEnabled,
} from '../src/videoRequestRoute.js';

const GLOBAL_RULES = ['launch', 'globals/global_commands_launch', 'globals/gui_nav', 'globals/mim_repeat', 'globals/mim_thanks'];
const ON = { [VIDEO_REQUEST_ENV]: 'true' };
const ask = (text, extra = {}) => ({ text, rules: GLOBAL_RULES, ...extra });
const QUESTION = { rules: ['launch'], intent: VIDEO_REQUEST_INTENT, entities: {} };

test('the video request route is off unless the setting is exactly "true"', () => {
  for (const env of [{}, { [VIDEO_REQUEST_ENV]: '' }, { [VIDEO_REQUEST_ENV]: 'false' }, { [VIDEO_REQUEST_ENV]: '1' }]) {
    assert.equal(videoRequestsEnabled(env), false);
    assert.equal(videoRequestAsQuestion(ask('play a sample clip on youtube'), env), null);
  }
  assert.equal(videoRequestsEnabled(ON), true);
});

test('explicit video requests become a general question', () => {
  for (const text of [
    'play a sample clip on youtube',
    'Hey Jibo, play the sample trailer on YouTube please.',
    'watch a video about volcanoes',
    'play the video sample song',
    'can you show me videos of penguins on you tube',
    'search youtube for cooking lessons',
  ]) {
    assert.deepEqual(videoRequestAsQuestion(ask(text), ON), QUESTION, text);
  }
});

test('bare playback words become a general question', () => {
  for (const text of ['play', 'Play.', 'resume', 'pause', 'pause the video', 'play it', 'keep going', 'carry on', 'hey jibo play']) {
    assert.deepEqual(videoRequestAsQuestion(ask(text), ON), QUESTION, text);
  }
  for (const text of ['play', 'pause']) assert.equal(videoRequestAsQuestion(ask(text), {}), null, text);
});

test('radio requests, ordinary questions and other commands are left alone', () => {
  for (const text of [
    'play jazz',
    'play some music',
    'play the radio',
    'what is a youtube video',
    'who made the first video game',
    'watch out for the dog',
    'take a video',
    'stop the video',
    'stop',
    'continue',
    'play a game',
    'play jazz again',
    '',
  ]) {
    assert.equal(videoRequestAsQuestion(ask(text), ON), null, text);
  }
});

test('only global, non-external requests with text qualify', () => {
  assert.equal(videoRequestAsQuestion({ text: 'play a sample clip on youtube', rules: ['clock/alarm_timer_query_menu'] }, ON), null);
  assert.equal(videoRequestAsQuestion({ text: 'play a sample clip on youtube' }, ON), null);
  assert.equal(videoRequestAsQuestion(ask('play a sample clip on youtube', { external: { dialogflow: {} } }), ON), null);
  assert.equal(videoRequestAsQuestion({ rules: GLOBAL_RULES }, ON), null);
  assert.equal(videoRequestAsQuestion(null, ON), null);
  assert.equal(videoRequestAsQuestion(ask(`play ${'x'.repeat(220)} on youtube`), ON), null);
});

test('the parse route applies the video route only when it is enabled', async () => {
  const previous = process.env[VIDEO_REQUEST_ENV];
  const post = async (server, data) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/v1/parse`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'NLU', data }),
    });
    return (await res.json()).data;
  };
  const server = await start(0);
  try {
    delete process.env[VIDEO_REQUEST_ENV];
    assert.equal((await post(server, ask('play a sample clip on youtube'))).intent, 'requestManageYoutube');

    process.env[VIDEO_REQUEST_ENV] = 'true';
    const routed = await post(server, ask('play a sample clip on youtube'));
    assert.deepEqual({ intent: routed.intent, rules: routed.rules }, { intent: VIDEO_REQUEST_INTENT, rules: ['launch'] });
    // The radio keeps its own requests.
    const radio = await post(server, ask('play jazz'));
    assert.equal(radio.intent, 'play');
    assert.equal(radio.entities.skill, '@be/radio');
    // A robot that reports a video player (media: true) keeps the play-video intent.
    assert.equal((await post(server, ask('play a sample clip on youtube', { media: true }))).intent, 'phoenixPlayVideo');
  } finally {
    if (previous === undefined) delete process.env[VIDEO_REQUEST_ENV];
    else process.env[VIDEO_REQUEST_ENV] = previous;
    await new Promise((resolve) => server.close(resolve));
  }
});
