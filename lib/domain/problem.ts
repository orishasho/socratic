export type DifficultyLevel = 1 | 2 | 3;

export type Problem = {
  id: string;
  equation: string;
  difficulty: DifficultyLevel;
};
