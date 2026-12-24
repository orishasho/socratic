import Anthropic from "@anthropic-ai/sdk";
import { modelFor, type ProfileRole } from "./models";
import { renderTranscript, type ModelPort } from "./modelPort";

/** ModelPort backed by the Claude API. Model names come only from the model config. */
export function anthropicModel(options: { apiKey?: string; profile?: string } = {}): ModelPort<ProfileRole> {
  const client = new Anthropic({ apiKey: options.apiKey ?? process.env.ANTHROPIC_API_KEY });
  return {
    async generate({ role, instruction, transcript }) {
      // max_tokens covers thinking and text together; if thinking used it all, retry once with more room.
      for (const maxTokens of [2_000, 8_000]) {
        const response = await client.messages.create({
          model: modelFor(role, options.profile),
          max_tokens: maxTokens,
          system: instruction,
          messages: [{ role: "user", content: `השיחה עד כה:\n${renderTranscript(transcript)}` }],
          output_config: { effort: "low" },
        });
        const text = response.content
          .flatMap((block) => (block.type === "text" ? [block.text] : []))
          .join("")
          .trim();
        if (text) return text;
      }
      throw new Error(`Empty reply from the ${role} model`);
    },
  };
}
