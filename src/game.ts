import { scoreAssociation, type ScoreResult } from "./agent.ts";
import { type Theme, selectRandomThemes } from "./themes.ts";

export interface RoundResult {
  theme: Theme;
  answer: string;
  aiScore: ScoreResult | null;
  timeBonus: number;
  totalScore: number;
  isForbidden: boolean;
  isTimeout: boolean;
}

export interface GameResult {
  totalScore: number;
  rounds: RoundResult[];
  rank: string;
}

const TOTAL_ROUNDS = 10;
const ROUND_TIME = 20; // seconds — generous for AI thinking time
const MAX_TIME_BONUS = 15;

export type GameState =
  | "idle"
  | "loading"
  | "playing"
  | "computing"
  | "roundResult"
  | "gameOver";

export type GameCallback = (state: GameState) => void;

export class Game {
  state: GameState = "idle";
  round = 0;
  score = 0;
  timeRemaining = ROUND_TIME;
  roundThemes: Theme[] = [];
  currentTheme: Theme | null = null;
  roundResults: RoundResult[] = [];
  timerHandle: ReturnType<typeof setInterval> | null = null;
  onChange: GameCallback;

  constructor(onChange: GameCallback) {
    this.onChange = onChange;
  }

  private emit(s: GameState) {
    this.state = s;
    this.onChange(s);
  }

  startGame(): void {
    this.round = 0;
    this.score = 0;
    this.roundResults = [];
    this.roundThemes = selectRandomThemes(TOTAL_ROUNDS);
    this.startRound();
  }

  startRound(): void {
    this.round++;
    this.currentTheme = this.roundThemes[this.round - 1];
    this.timeRemaining = ROUND_TIME;
    this.emit("playing");
  }

  startTimer(
    onTick: (remaining: number) => void,
    onTimeout: () => void,
  ): void {
    this.stopTimer();
    this.timerHandle = setInterval(() => {
      this.timeRemaining--;
      onTick(this.timeRemaining);
      if (this.timeRemaining <= 0) {
        this.stopTimer();
        onTimeout();
      }
    }, 1000);
  }

  stopTimer(): void {
    if (this.timerHandle) {
      clearInterval(this.timerHandle);
      this.timerHandle = null;
    }
  }

  async submitAnswer(answer: string): Promise<RoundResult> {
    this.stopTimer();
    this.emit("computing");

    const theme = this.currentTheme!;
    const trimmed = answer.trim();
    const lowered = trimmed.toLowerCase();

    // Local checks first
    const isForbidden =
      trimmed.length > 0 &&
      (theme.forbidden.some((f) => f === lowered) ||
        lowered === theme.word.toLowerCase());

    const isTimeout = trimmed.length === 0;

    let aiScore: ScoreResult | null = null;
    if (!isForbidden && !isTimeout) {
      aiScore = await scoreAssociation(theme.word, theme.forbidden, trimmed);
    }

    const baseScore = isForbidden
      ? 0
      : isTimeout
        ? 0
        : aiScore?.score ?? 0;

    const timeBonus =
      isForbidden || isTimeout
        ? 0
        : Math.round((this.timeRemaining / ROUND_TIME) * MAX_TIME_BONUS);

    const totalScore = Math.max(0, baseScore + timeBonus);

    const result: RoundResult = {
      theme,
      answer: trimmed,
      aiScore,
      timeBonus,
      totalScore,
      isForbidden,
      isTimeout,
    };

    this.roundResults.push(result);
    this.score += totalScore;

    this.emit("roundResult");
    return result;
  }

  nextRound(): void {
    if (this.round >= TOTAL_ROUNDS) {
      this.emit("gameOver");
    } else {
      this.startRound();
    }
  }

  getGameResult(): GameResult {
    return {
      totalScore: this.score,
      rounds: this.roundResults,
      rank: getRank(this.score),
    };
  }
}

function getRank(score: number): string {
  if (score >= 1000) return "完全なる精神";
  if (score >= 800) return "AIの思考";
  if (score >= 600) return "意味の天才";
  if (score >= 400) return "連想マスター";
  if (score >= 200) return "連想入門者";
  return "言葉の新人";
}
