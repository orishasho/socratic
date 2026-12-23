import { describe, expect, it } from "vitest";
import { classifyMessage } from "./classifyMessage";
import { scriptedModel } from "@/lib/model/scriptedModel";

describe("classifyMessage", () => {
  it.each([
    ["Off-topic", "off_topic"],
    ["off topic", "off_topic"],
    ["MANIPULATION.", "manipulation"],
    ["stuck", "stuck"],
    ["not stuck, it is a question", "question"],
    ["", "question"],
  ])("reads %j as %s", async (answer, label) => {
    const model = scriptedModel({ classifier: () => answer });
    expect(await classifyMessage(model, [{ from: "student", kind: "message", text: "..." }])).toBe(label);
  });
});
