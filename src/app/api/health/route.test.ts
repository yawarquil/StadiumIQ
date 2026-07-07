// @vitest-environment node
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { GET } from "./route";

const healthShape = z.object({
  app: z.literal("stadiumiq"),
  status: z.literal("ok"),
  aiMode: z.enum(["mock", "gemini"]),
  timestamp: z.string(),
});

describe("GET /api/health", () => {
  it("reports ok with the active AI mode and a timestamp", async () => {
    const response = GET();

    expect(response.status).toBe(200);
    const body: unknown = await response.json();
    const parsed = healthShape.parse(body);
    // The test environment sets no GEMINI_API_KEY, so mock mode must be active.
    expect(parsed.aiMode).toBe("mock");
    expect(Number.isNaN(Date.parse(parsed.timestamp))).toBe(false);
  });
});
