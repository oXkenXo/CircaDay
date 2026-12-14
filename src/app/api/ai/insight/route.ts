import { fallbackInsight } from "@/lib/ai/fallback/insight";
import { callGemini } from "@/lib/ai/gemini";
import { runAiEndpoint } from "@/lib/ai/pipeline";
import { buildInsightPrompt } from "@/lib/ai/prompts";
import {
  AI_INSIGHT_RESPONSE_SCHEMA,
  aiInsightInputSchema,
  aiInsightOutputSchema,
} from "@/lib/ai/schemas";
import { getActiveEnergyTipsSafe } from "@/lib/server/cms";

export async function POST(req: Request) {
  return runAiEndpoint({
    action: "ai.insight",
    req,
    inputSchema: aiInsightInputSchema,
    outputSchema: aiInsightOutputSchema,
    buildPrompt: buildInsightPrompt,
    responseSchema: AI_INSIGHT_RESPONSE_SCHEMA,
    callAi: callGemini,
    fallback: async (input) => {
      const tips = await getActiveEnergyTipsSafe();
      return fallbackInsight(input, tips);
    },
    buildMetadata: (input) => ({
      zone: input.zone,
      journal_included: Boolean(input.journalText && input.journalText.length > 0),
      journal_len: input.journalText?.length ?? 0,
    }),
  });
}
