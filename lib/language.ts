export const POLL_LANGUAGES = [
  { code: "en", name: "English", native: "English", script: "Latin" },
  { code: "hi", name: "Hindi", native: "हिन्दी", script: "Devanagari" },
  { code: "te", name: "Telugu", native: "తెలుగు", script: "Telugu" },
] as const;

export type PollLanguage = (typeof POLL_LANGUAGES)[number]["code"];

const EXTRA = /[\s\d.,?!'"“”‘’:;\-–—()[\]/&%@#₹+*]/u;

export function isPollLanguage(value: unknown): value is PollLanguage {
  return value === "en" || value === "hi" || value === "te";
}

export function languageOf(code: PollLanguage) {
  return POLL_LANGUAGES.find((item) => item.code === code) ?? POLL_LANGUAGES[0];
}

function letterPattern(code: PollLanguage) {
  if (code === "te") return /\p{Script=Telugu}/u;
  if (code === "hi") return /\p{Script=Devanagari}/u;
  return /\p{Script=Latin}/u;
}

export function matchesLanguage(value: string, code: PollLanguage) {
  const letter = letterPattern(code);
  let sawLetter = false;
  for (const char of value) {
    if (letter.test(char)) {
      sawLetter = true;
      continue;
    }
    if (EXTRA.test(char)) continue;
    return false;
  }
  return value.trim() === "" || sawLetter;
}

export function keepScript(value: string, code: PollLanguage) {
  const letter = letterPattern(code);
  let next = "";
  for (const char of value) {
    if (letter.test(char) || EXTRA.test(char)) next += char;
  }
  return next;
}

export function languageHint(code: PollLanguage) {
  const language = languageOf(code);
  if (code === "te") return "Type in Telugu only. English letters are not accepted in this poll.";
  if (code === "hi") return "Type in Hindi only. Use Devanagari letters for this poll.";
  return `Type in ${language.name}. Use ${language.script} letters for this poll.`;
}
