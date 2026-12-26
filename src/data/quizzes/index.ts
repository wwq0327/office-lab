import type { QuizDefinition } from '../../lib/quiz-engine/types';
import { bossDecoder } from './boss-decoder';

export const QUIZZES: QuizDefinition[] = [bossDecoder];

export const QUIZ_MAP: Record<string, QuizDefinition> = Object.fromEntries(
  QUIZZES.map((quiz) => [quiz.meta.slug, quiz]),
);

export function getQuiz(slug: string): QuizDefinition | undefined {
  return QUIZ_MAP[slug];
}
