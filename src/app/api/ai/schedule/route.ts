import { fallbackSchedule } from "@/lib/ai/fallback/schedule";
import { callGemini } from "@/lib/ai/gemini";
import { runAiEndpoint } from "@/lib/ai/pipeline";
import { buildSchedulePrompt } from "@/lib/ai/prompts";
import {
  AI_SCHEDULE_RESPONSE_SCHEMA,
  aiScheduleInputSchema,
  aiScheduleOutputSchema,
} from "@/lib/ai/schemas";
import { validateScheduleOutput } from "@/lib/ai/validate";
import { withConstants } from "@/lib/engine/engine";
import { getAppConfig } from "@/lib/server/config";

export async function POST(req: Request) {
  return runAiEndpoint({
    action: "ai.schedule",
    req,
    inputSchema: aiScheduleInputSchema,
    outputSchema: aiScheduleOutputSchema,
    buildPrompt: buildSchedulePrompt,
    responseSchema: AI_SCHEDULE_RESPONSE_SCHEMA,
    validateLogic: validateScheduleOutput,
    callAi: callGemini,
    fallback: async (input) => {
      const cfg = await getAppConfig();
      return fallbackSchedule(input, withConstants(cfg.engine_constants));
    },
    buildMetadata: (input, output) => ({
      task_count: input.tasks.length,
      heavy_count: input.tasks.filter((t) => t.load === "heavy").length,
      title_total_len: input.tasks.reduce((sum, t) => sum + t.title.length, 0),
      scheduled: output.scheduledTasks.length,
      deferred: output.deferredTasks.length,
    }),
  });
}
