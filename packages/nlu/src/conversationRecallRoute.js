// Opt-in route for questions about the conversation itself.
//
// "What was the joke you told me", "what did I ask you earlier", "what was your
// last answer": the launch grammar gives these to whatever rule happens to fit a
// few of the words (requestTellAboutThing about Jibo, a GUI selectItem, idle,
// requestManageReminders), and none of those can answer, because no skill on
// the robot keeps a record of what was said.
//
// With ETCO_parser_conversationRecallAsQuestions=true, such a request on a
// global turn is returned as a general question before the grammar runs, so it
// reaches the deployment's answer handler. That is only useful when the answer
// handler keeps the conversation (a conversational model with memory).
//
// A match needs both a question or recall word (what, which, when, remember,
// remind, …) and a reference to earlier speech ("you told", "did I ask", "we
// talked about", "the first joke", "your last answer"). The bare repeat
// requests ("what did you say", "repeat that") are left to the robot's own
// repeat rule. Off by default: the original parser has no such route.

export const CONVERSATION_RECALL_ENV = 'ETCO_parser_conversationRecallAsQuestions';
export const CONVERSATION_RECALL_INTENT = 'generalQuestions';

const ASKING = /\b(?:what|which|who|when|where|why|how|remember|remind|repeat)\b/;
const EARLIER_SPEECH = [
  /\b(?:you|i|we) (?:just |first |last |already |were )?(?:told|said|asked|mentioned|talked about|talking about|discussed|answered)\b/,
  /\bdid (?:you|i|we) (?:just |first |last )?(?:say|tell|ask|mention|talk about|discuss)\b/,
  /\b(?:the|that|your|my) (?:first|last|previous|earlier) (?:joke|question|thing|answer|one|video)\b/,
  /\b(?:were|are) we talking about\b/,
];
// The robot's own repeat rule already handles these.
const BARE_REPEAT = /^(?:what did you (?:just )?say|(?:can you )?(?:repeat|say) (?:that|it)(?: again)?)$/;
const MIN_WORDS = 4;

export function conversationRecallEnabled(env = process.env) {
  return env[CONVERSATION_RECALL_ENV] === 'true';
}

/**
 * @param {{text?:string, rules?:string[], external?:object}} request the parse request
 * @param {object} [env]
 * @returns {{rules:string[], intent:string, entities:object}|null} a general-question
 *   result for a question about the conversation, or null to parse the request normally
 */
export function conversationRecallAsQuestion(request, env = process.env) {
  if (!conversationRecallEnabled(env)) return null;
  if (!request || request.external || typeof request.text !== 'string') return null;
  if (!Array.isArray(request.rules) || !request.rules.includes('launch')) return null;
  const text = request.text.toLowerCase().replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^(?:hey |ok |okay )?jibo /, '').replace(/^please /, '').replace(/ please$/, '');
  if (!text || text.length > 300 || text.split(' ').length < MIN_WORDS) return null;
  if (BARE_REPEAT.test(text) || !ASKING.test(text) || !EARLIER_SPEECH.some((re) => re.test(text))) return null;
  return { rules: ['launch'], intent: CONVERSATION_RECALL_INTENT, entities: {} };
}
