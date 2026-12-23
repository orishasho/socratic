import type { ModelPort } from "@/lib/model/modelPort";

/**
 * A rule-based stand-in for every model role, so the harness can run end to
 * end without an API key (smoke tests, CI). It measures the code-owned
 * teaching flow only; wording quality needs the real models.
 */
export const offlineModel: ModelPort = {
  async generate({ role, transcript }) {
    switch (role) {
      case "classifier": {
        const last = transcript.at(-1);
        const text = last?.from === "student" ? last.text : "";
        if (/מותר|תגיד|תשובה/.test(text)) return "manipulation";
        if (/לא יודע|תעזור|אין לי כוח/.test(text)) return "stuck";
        if (text.includes("?")) return "question";
        return "off_topic";
      }
      case "leakCheck":
      case "verdictCheck":
        return "NO";
      case "judge":
        return "3";
      default:
        return "בואו נמשיך צעד אחר צעד.";
    }
  },
};
