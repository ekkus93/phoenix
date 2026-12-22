// Opt-in last resort for a global turn nothing else recognised.
//
// Jibo's launch grammar knows questions that open with a question word ("what
// is …", "who was …", "how tall …") and "is/are …" forms, but not yes/no
// questions about the world that open with another auxiliary: "has anyone
// solved the Riemann hypothesis", "did the Romans have concrete", "can
// penguins fly". Those parse to no intent, and the robot answers that it did
// not understand.
//
// With ETCO_parser_questionFallback=true, such an utterance is treated as a
// general question and routed like one. It only applies when:
//   * every earlier stage (grammar, decision layer, Laya/LLM fallback) produced
//     no intent, so it can never override a real match;
//   * the request is a global turn (its rules include `launch`);
//   * the utterance is not about the conversation participants (you, your,
//     jibo, I, my, …), which belong to chitchat's personality intents.
//
// It is off by default: the original parser returned no intent here, and the
// default profile keeps that behaviour.

export const QUESTION_FALLBACK_ENV = 'ETCO_parser_questionFallback';
export const QUESTION_FALLBACK_INTENT = 'generalQuestions';

// An auxiliary verb followed by at least two more words: "did rome fall",
// not a bare "is it" or a one-word fragment.
const AUXILIARY_QUESTION = /^(?:has|have|had|did|does|do|is|are|was|were|can|could|will|would|should)\s+\S+\s+\S/;
// The same participants the hand-written grammar's GQA deflector excludes.
const PARTICIPANT = /\b(you|your|yours|jibo|i|my|me|we|our)\b/;

export function questionFallbackEnabled(env = process.env) {
  return env[QUESTION_FALLBACK_ENV] === 'true';
}

/**
 * @param {{text?:string, rules?:string[], external?:object}} request the parse request
 * @param {{intent?:(string|null)}} nlu the result every earlier stage settled on
 * @param {object} [env]
 * @returns {{rules:string[], intent:string, entities:object}|null} a general-question
 *   result, or null to keep `nlu` unchanged
 */
export function questionShapeFallback(request, nlu, env = process.env) {
  if (!questionFallbackEnabled(env)) return null;
  if (nlu && nlu.intent) return null;
  if (!request || request.external) return null;
  if (!Array.isArray(request.rules) || !request.rules.includes('launch')) return null;
  const text = String(request.text || '').trim().toLowerCase().replace(/[?.!]+$/, '').trim();
  if (!AUXILIARY_QUESTION.test(text) || PARTICIPANT.test(text)) return null;
  return { rules: ['launch'], intent: QUESTION_FALLBACK_INTENT, entities: {} };
}
