// Opt-in route for explicit video requests on a robot without a video player skill.
//
// Jibo's launch grammar maps "play … on YouTube" to chitchat's requestManageYoutube,
// whose only answer is that he cannot do that. Phoenix's own play-video intent
// (mediaPlay.js) applies only when the robot reports the JiboTube app installed.
//
// With ETCO_parser_videoRequestsAsQuestions=true, an explicit video request on a
// global turn is returned as a general question instead, so it reaches the
// deployment's answer handler, which can hand it to a media service of its own.
// It runs after the JiboTube check, so a robot with JiboTube keeps that path.
//
// The same setting covers the bare playback words a person says to a video that is
// already showing ("play", "resume", "pause", "keep going"). The grammar has no
// parse for them on a global turn, so the robot would say it does not understand;
// as a general question the answer handler can acknowledge them instead.
//
// Only explicit forms match: "… on YouTube", "the video …", "search YouTube for …".
// "play jazz" stays with the radio, and a question that merely mentions a video is
// parsed as before. Off by default: the original parser has no such route.

export const VIDEO_REQUEST_ENV = 'ETCO_parser_videoRequestsAsQuestions';
export const VIDEO_REQUEST_INTENT = 'generalQuestions';

const PATTERNS = [
  /^(?:play|watch|put on|show|find|search for)\s+(?:me\s+)?(?:(?:the|a|an|some)\s+)?(?:videos?\s+(?:of|about|called|for|on)?\s*)?.+?\s+(?:on|from|in)\s+you\s?tube$/,
  /^(?:play|watch|put on|show)\s+(?:me\s+)?(?:the|a|an|some)\s+(?:you\s?tube\s+)?videos?\s+(?:of|about|called|for|on)?\s*\S.*$/,
  /^(?:search|look on)\s+you\s?tube\s+for\s+\S.*$/,
];

const PLAYBACK_WORDS = /^(?:(?:play|resume|unpause|pause)(?: (?:it|that|this|the video|the movie))?|keep (?:going|playing)|carry on|go on|play (?:it )?again)$/;

export function videoRequestsEnabled(env = process.env) {
  return env[VIDEO_REQUEST_ENV] === 'true';
}

/**
 * @param {{text?:string, rules?:string[], external?:object}} request the parse request
 * @param {object} [env]
 * @returns {{rules:string[], intent:string, entities:object}|null} a general-question
 *   result for an explicit video request, or null to parse the request normally
 */
export function videoRequestAsQuestion(request, env = process.env) {
  if (!videoRequestsEnabled(env)) return null;
  if (!request || request.external || typeof request.text !== 'string') return null;
  if (!Array.isArray(request.rules) || !request.rules.includes('launch')) return null;
  const text = request.text.toLowerCase().replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^(?:hey |ok |okay )?jibo /, '').replace(/^(?:can|could|would|will) you /, '').replace(/^please /, '').replace(/ please$/, '');
  if (!text || text.length > 200 || !(PLAYBACK_WORDS.test(text) || PATTERNS.some((re) => re.test(text)))) return null;
  return { rules: ['launch'], intent: VIDEO_REQUEST_INTENT, entities: {} };
}
