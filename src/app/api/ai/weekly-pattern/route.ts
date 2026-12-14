import { fallbackWeeklyPattern } from "@/lib/ai/fallback/weeklyPattern";
import { callGemini } from "@/lib/ai/gemini";
import { runAiEndpoint } from "@/lib/ai/pipeline";
import { buildWeeklyPatternPrompt } from "@/lib/ai/prompts";
import {
  AI_WEEKLY_PATTERN_RESPONSE_SCHEMA,
  aiWeeklyPatternInputSchema,
  aiWeeklyPatternOutputSchema,
} from "@/lib/ai/schemas";

export async function POST(req: Request) {
  return runAiEndpoint({
    action: "ai.weekly_pattern",
    req,
    inputSchema: aiWeeklyPatternInputSchema,
    outputSchema: aiWeeklyPatternOutputSchema,
    buildPrompt: buildWeeklyPatternPrompt,
    responseSchema: AI_WEEKLY_PATTERN_RESPONSE_SCHEMA,
    callAi: callGemini,
    fallback: (input) => fallbackWeeklyPattern(input),
    buildMetadata: (input) => ({
      day_count: input.days.length,
      late_caffeine_days: input.days.filter((d) => d.lateCaffeine).length,
    }),
  });
}
