import { loadModel, isWebGPUAvailable } from "./agent.ts";
import { type RoundResult, Game } from "./game.ts";
import "./style.css";

const game = new Game(handleStateChange);

// --- DOM helpers ---
const $ = (id: string) => document.getElementById(id)!;

const screens = {
  start: $("screen-start"),
  loading: $("screen-loading"),
  game: $("screen-game"),
  result: $("screen-result"),
  gameover: $("screen-gameover"),
};

const els = {
  // Loading
  progressInner: $("progress-inner"),
  progressText: $("progress-text"),
  // Game
  roundBadge: $("round-badge"),
  timerText: $("timer-text"),
  timerBarInner: $("timer-bar-inner"),
  themeWord: $("theme-word"),
  themeCategory: $("theme-category"),
  themeDifficulty: $("theme-difficulty"),
  forbiddenWords: $("forbidden-words"),
  wordInput: $("word-input") as HTMLInputElement,
  submitBtn: $("submit-btn"),
  scoreDisplay: $("score-display"),
  // Result
  resultPair: $("result-pair"),
  simBarInner: $("sim-bar-inner"),
  simLabel: $("sim-label"),
  simFeedback: $("sim-feedback"),
  aiComment: $("ai-comment"),
  scoreBase: $("score-base"),
  scoreTime: $("score-time"),
  scoreTotal: $("score-total"),
  // Game Over
  finalScore: $("final-score"),
  finalRank: $("final-rank"),
  roundHistory: $("round-history"),
  // GPU badge
  gpuBadge: $("gpu-badge"),
};

// --- Init ---
function init() {
  const gpu = isWebGPUAvailable();
  els.gpuBadge.textContent = gpu ? "WebGPU" : "WASM";
  els.gpuBadge.className = `gpu-badge ${gpu ? "webgpu" : "wasm"}`;

  $("btn-start").addEventListener("click", handleStart);
  els.submitBtn.addEventListener("click", handleSubmit);
  $("word-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") handleSubmit();
  });
  $("btn-next").addEventListener("click", handleNext);
  $("btn-restart").addEventListener("click", handleRestart);

  showScreen("start");
}

function showScreen(name: keyof typeof screens) {
  Object.entries(screens).forEach(([key, el]) => {
    el.classList.toggle("active", key === name);
  });
}

// --- Handlers ---
async function handleStart() {
  showScreen("loading");
  try {
    await loadModel((progress) => {
      els.progressInner.style.width = `${progress}%`;
      els.progressText.textContent = `${progress}%`;
    });
    game.startGame();
  } catch (err) {
    els.progressText.textContent =
      "モデルの読み込みに失敗しました。WebGPU対応ブラウザ（Chrome 113+）でお試しください。";
    console.error(err);
  }
}

function handleStateChange(state: string) {
  switch (state) {
    case "playing":
      showScreen("game");
      renderGameScreen();
      break;
    case "computing":
      els.submitBtn.disabled = true;
      els.submitBtn.textContent = "AI判定中...";
      els.wordInput.disabled = true;
      break;
  }
}

function renderGameScreen() {
  const theme = game.currentTheme!;

  els.roundBadge.textContent = `ラウンド ${game.round} / 10`;
  els.themeWord.textContent = theme.word;
  els.themeCategory.textContent = theme.category;
  els.themeDifficulty.textContent =
    theme.difficulty === "easy"
      ? "かんたん"
      : theme.difficulty === "medium"
        ? "ふつう"
        : "むずかしい";
  els.themeDifficulty.className = `theme-difficulty ${theme.difficulty}`;
  els.scoreDisplay.innerHTML = `スコア: <span class="score-value">${game.score}</span>`;

  // Forbidden words
  els.forbiddenWords.innerHTML = theme.forbidden
    .map((w) => `<span class="forbidden-word">${w}</span>`)
    .join("");

  // Reset input
  els.wordInput.value = "";
  els.wordInput.disabled = false;
  els.submitBtn.disabled = false;
  els.submitBtn.textContent = "送信";
  els.wordInput.focus();

  // Timer
  els.timerText.textContent = `${game.timeRemaining}秒`;
  els.timerText.className = "timer";
  els.timerBarInner.style.width = "100%";
  els.timerBarInner.className = "timer-bar-inner";

  game.startTimer(
    (remaining) => {
      els.timerText.textContent = `${remaining}秒`;
      const pct = (remaining / 20) * 100;
      els.timerBarInner.style.width = `${pct}%`;
      if (remaining <= 5) {
        els.timerText.classList.add("warning");
        els.timerBarInner.classList.add("warning");
      }
    },
    () => {
      handleSubmit();
    },
  );
}

async function handleSubmit() {
  if (game.state !== "playing" && game.state !== "computing") return;

  const answer = els.wordInput.value;
  const result = await game.submitAnswer(answer);
  renderResult(result);
}

function renderResult(result: RoundResult) {
  showScreen("result");

  const answerDisplay = result.isTimeout
    ? "（時間切れ）"
    : result.answer;

  els.resultPair.innerHTML =
    `<span class="word">「${result.theme.word}」</span> &rarr; <span class="word">「${answerDisplay}」</span>`;

  const scorePct = result.isForbidden
    ? 0
    : result.isTimeout
      ? 0
      : result.aiScore?.score ?? 0;

  // Color
  const color =
    result.isForbidden || result.isTimeout
      ? "var(--danger)"
      : scorePct >= 70
        ? "var(--success)"
        : scorePct >= 40
          ? "var(--accent)"
          : "var(--primary)";

  els.simBarInner.style.width = "0%";
  els.simBarInner.style.background = color;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      els.simBarInner.style.width = `${scorePct}%`;
    });
  });

  els.simLabel.textContent = result.isForbidden
    ? "禁止ワード!"
    : result.isTimeout
      ? "時間切れ"
      : `${scorePct}点`;
  els.simLabel.style.color = color;

  els.simFeedback.textContent = result.isForbidden
    ? "禁止ワードが使われています"
    : result.isTimeout
      ? "時間内に回答できませんでした"
      : scorePct >= 80
        ? "すばらしい連想!"
        : scorePct >= 60
          ? "good!"
          : scorePct >= 40
            ? "なかなか!"
            : scorePct >= 20
              ? "もうひとひねり"
              : "つながりが薄いかも...";
  els.simFeedback.style.color = color;

  // AI comment
  els.aiComment.textContent = result.aiScore?.comment ?? "";
  els.aiComment.classList.toggle("hidden", !result.aiScore?.comment);

  // Score breakdown
  const baseScore = result.isForbidden
    ? 0
    : result.isTimeout
      ? 0
      : result.aiScore?.score ?? 0;

  els.scoreBase.textContent = `${baseScore} pt`;
  els.scoreBase.className = `value${baseScore > 0 ? " positive" : ""}`;

  els.scoreTime.textContent =
    result.timeBonus > 0 ? `+${result.timeBonus} pt` : "0 pt";
  els.scoreTime.className = `value${result.timeBonus > 0 ? " positive" : ""}`;

  els.scoreTotal.textContent = `${result.totalScore} pt`;

  $("btn-next").textContent =
    game.round >= 10 ? "結果を見る" : "次のラウンド";
}

function handleNext() {
  if (game.round >= 10) {
    renderGameOver();
  } else {
    game.nextRound();
  }
}

function renderGameOver() {
  showScreen("gameover");
  const result = game.getGameResult();

  els.finalScore.textContent = `${result.totalScore}`;
  els.finalRank.textContent = result.rank;

  els.roundHistory.innerHTML = result.rounds
    .map(
      (r, i) => `<div class="history-row">
      <span class="history-theme">${i + 1}. ${r.theme.word}</span>
      <span class="history-answer">${r.isTimeout ? "---" : r.answer}</span>
      <span class="history-score">${r.totalScore} pt</span>
    </div>`,
    )
    .join("");
}

function handleRestart() {
  game.startGame();
}

init();
