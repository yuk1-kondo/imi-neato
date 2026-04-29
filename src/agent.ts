import { pipeline } from "@huggingface/transformers";

const MODEL_ID = "onnx-community/gemma-4-E2B-it-ONNX";

const SYSTEM_PROMPT = `あなたは「意味ねあと」という言葉の連想ゲームの審判AIです。

お題の言葉に対してプレイヤーが連想した言葉を0から100点で評価してください。

評価基準:
- 意味的な近さ: お題と連想言葉の意味的な関連性が高いほど高得点
- お題と全く関係ない言葉や的外れな回答は低得点

必ず以下の形式のみで回答してください。他の説明は一切不要です:
SCORE: (0から100の整数)
COMMENT: (30文字以内の日本語で一言コメント)`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let pipe: any = null;

export async function loadModel(
  onProgress: (progress: number) => void,
): Promise<void> {
  const hasWebGPU = !!(navigator as unknown as { gpu?: unknown }).gpu;
  const device = hasWebGPU ? "webgpu" : "wasm";

  pipe = await pipeline("text-generation", MODEL_ID, {
    dtype: "q4f16",
    device,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    progress_callback: (info: any) => {
      if (info.status === "progress_total") {
        onProgress(Math.round(info.progress));
      }
    },
  });
}

export interface ScoreResult {
  score: number;
  comment: string;
}

export async function scoreAssociation(
  theme: string,
  forbidden: string[],
  answer: string,
): Promise<ScoreResult> {
  if (!pipe) throw new Error("Model not loaded");

  const userMsg = `お題「${theme}」、禁止ワード（${forbidden.join("、")}）に対する連想: ${answer}`;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result: any[] = await pipe(
    [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userMsg },
    ],
    {
      max_new_tokens: 128,
      do_sample: false,
    },
  );

  const generated = result[0].generated_text;
  // Extract assistant response — last message in the conversation
  const last = generated[generated.length - 1];
  const text: string = last.content || "";

  return parseResponse(text);
}

function parseResponse(text: string): ScoreResult {
  const scoreMatch = text.match(/SCORE:\s*(\d+)/);
  const commentMatch = text.match(/COMMENT:\s*(.+)/);

  const raw = scoreMatch ? parseInt(scoreMatch[1], 10) : 50;
  const score = Math.min(100, Math.max(0, isNaN(raw) ? 50 : raw));
  const comment = commentMatch
    ? commentMatch[1].trim()
    : text.replace(/SCORE:\s*\d+/i, "").trim().slice(0, 60) || "評価完了";

  return { score, comment };
}

export function isWebGPUAvailable(): boolean {
  return !!(navigator as unknown as { gpu?: unknown }).gpu;
}
