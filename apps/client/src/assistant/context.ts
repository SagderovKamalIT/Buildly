export type Exchange = { question: string; answer: string };

export const maxQuestionLength = 1000;
const contextTurnLimit = 2;
const contextTextLimit = 400;

export function recentExchanges(exchanges: readonly Exchange[]): Exchange[] {
  return exchanges.slice(-contextTurnLimit).map(({ question, answer }) => ({
    question: question.slice(0, contextTextLimit),
    answer: answer.slice(0, contextTextLimit),
  }));
}

export function readExchanges(value: unknown): Exchange[] | null {
  if (!Array.isArray(value) || value.length > contextTurnLimit) return null;
  const exchanges: Exchange[] = [];
  for (const entry of value) {
    if (!entry || typeof entry.question !== "string" || typeof entry.answer !== "string" ||
        !entry.question.trim() || !entry.answer.trim() ||
        entry.question.length > contextTextLimit || entry.answer.length > contextTextLimit) return null;
    exchanges.push({ question: entry.question, answer: entry.answer });
  }
  return exchanges;
}
