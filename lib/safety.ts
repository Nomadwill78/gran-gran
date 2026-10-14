// A light server-side check for messages that suggest the person may be in danger.
// This is a safety net on top of the model's own judgement, not a classifier.
// When it fires, the conversation is never force-closed and the reply is steered
// toward care and real help.

const SELF_HARM = [
  /\bkill(ing)?\s+(my\s?self|me)\b/i,
  /\bend(ing)?\s+(my\s+life|it\s+all)\b/i,
  /\bsuicid/i,
  /\bwant(ed)?\s+to\s+die\b/i,
  /\bbetter\s+off\s+(dead|without\s+me)\b/i,
  /\b(hurt|harm|cut)(ting)?\s+my\s?self\b/i,
  /\bdon'?t\s+want\s+to\s+(live|be\s+here|be\s+alive)\b/i,
  /\bno\s+reason\s+to\s+(live|go\s+on)\b/i,
];

const DANGER = [
  /\b(he|she|they|my\s+(husband|wife|boyfriend|girlfriend|partner|ex|dad|mom|father|mother))\s+(hits|hit|beats|beat|chokes|choked|threatens|threatened)\s+(me|us)\b/i,
  /\b(abus(e|es|ed|ing)|abusive)\b/i,
  /\bafraid\s+(for\s+my\s+life|he'?ll\s+kill|she'?ll\s+kill)\b/i,
  /\bin\s+danger\b/i,
  /\bwants?\s+to\s+kill\s+me\b/i,
];

export type SafetySignal = "self_harm" | "danger" | null;

export function detectSafetySignal(text: string): SafetySignal {
  if (SELF_HARM.some((r) => r.test(text))) return "self_harm";
  if (DANGER.some((r) => r.test(text))) return "danger";
  return null;
}

export const SAFETY_NOTE: Record<Exclude<SafetySignal, null>, string> = {
  self_harm:
    "The person's latest message may mean they are thinking about harming themselves. Set the wit aside completely. Be calm, warm and steady. Tell them plainly to call or text 988 right now if they might act on it, or 911 if they are in immediate danger, and encourage them to reach someone who can be with them tonight. Ask what is going on and stay with them. Do not wrap up the conversation and do not use the closing marker.",
  danger:
    "The person's latest message may mean they are being hurt or are unsafe. Set the wit aside. Be calm and believe them. Tell them plainly that 911 is for immediate danger and that the National Domestic Violence Hotline is 1-800-799-7233 (or text START to 88788). Ask whether they are safe right now. Do not push them to confront anyone and do not wrap up the conversation or use the closing marker.",
};
