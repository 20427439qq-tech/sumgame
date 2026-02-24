export type GameMode = 'classic' | 'time';

export interface Block {
  id: string;
  value: number;
  row: number;
  col: number;
  isRemoving?: boolean;
}

export interface GameState {
  grid: Block[];
  target: number;
  score: number;
  selectedIds: string[];
  gameOver: boolean;
  mode: GameMode;
  timeLeft: number;
  level: number;
}
