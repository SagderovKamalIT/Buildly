export const declarationLessonId = "variables";

export const declarationExercise = {
  instruction: 'Объяви переменную name с помощью let и присвой ей строку "Buildly".',
  hint: "После let укажи имя, затем знак = и значение в одинарных или двойных кавычках.",
  explanation: 'let объявляет переменную name. Справа от знака = стоит строковое значение "Buildly".',
  maxLength: 500,
} as const;

export function checkDeclaration(source: string) {
  if (source.length > declarationExercise.maxLength) return false;
  return /^\s*let\s+name\s*=\s*(["'])Buildly\1\s*;?\s*$/u.test(source);
}
