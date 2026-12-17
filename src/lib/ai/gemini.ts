import "server-only";
import { GoogleGenAI, type Schema } from "@google/genai";
import type { AiCallResult, AiPrompt } from "@/lib/ai/pipeline";
import { formatUserDataBlock } from "@/lib/ai/prompts";
import { getServerEnv } from "@/lib/server/env";

function isAbortError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return (
    err.name === "AbortError" ||
    err.message.toLowerCase().includes("abort") ||
    err.message.toLowerCase().includes("timeout")
  );
}

function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const maybeStatus = (err as { status?: unknown; code?: unknown }).status;
  const maybeCode = (err as { code?: unknown }).code;
  if (maybeStatus === 429 || maybeCode === 429) return true;
  const msg = err instanceof Error ? err.message.toUpperCase() : "";
  return msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED") || msg.includes("QUOTA");
}

/**
 * Pemanggilan Gemini terstruktur lewat @google/genai (BACKEND.md 8.1 & 8.2).
 * - Model dibaca dari env GEMINI_MODEL (tidak di-hardcode).
 * - systemInstruction terpisah dari blok JSON DATA_PENGGUNA.
 * - Tanpa tool/function calling; suhu 0.4; timeout via AbortController + timer.
 */
export async function callGemini(
  prompt: AiPrompt,
  responseSchema: Record<string, unknown>,
  timeoutMs: number,
): Promise<AiCallResult> {
  const env = getServerEnv();
  const apiKey = env.GEMINI_API_KEY;
  const model = env.GEMINI_MODEL;

  if (!apiKey || !model) {
    return { ok: false, reason: "UPSTREAM_ERROR" };
  }

  const controller = new AbortController();
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
      reject(new Error("AI_TIMEOUT"));
    }, Math.max(1, timeoutMs));
  });

  try {
    // Key awalan "AQ." adalah Vertex AI Express Mode; key standar "AIza..." memakai AI Studio.
    const ai = new GoogleGenAI({
      apiKey,
      ...(apiKey.startsWith("AQ.") ? { vertexai: true } : {}),
    });
    const response = await Promise.race([
      ai.models.generateContent({
        model,
        contents: formatUserDataBlock(prompt.data),
        config: {
          systemInstruction: prompt.system,
          temperature: 0.4,
          responseMimeType: "application/json",
          responseSchema: responseSchema as Schema,
          abortSignal: controller.signal,
        },
      }),
      timeoutPromise,
    ]);

    const rawText = response.text?.trim() ?? "";
    if (!rawText) {
      return { ok: false, reason: "UPSTREAM_ERROR", model };
    }

    return { ok: true, rawText, model };
  } catch (err) {
    if (timedOut || isAbortError(err)) {
      return { ok: false, reason: "TIMEOUT", model };
    }
    if (isQuotaError(err)) {
      return { ok: false, reason: "QUOTA", model };
    }
    return { ok: false, reason: "UPSTREAM_ERROR", model };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
