import { describe, expect, it } from "vitest";
import { formatMinScaleLabel, parseMinScale } from "../src/codes.js";
import { createApp } from "../src/index.js";
import { createMockFetcher } from "./fixtures.js";

describe("earthquake minScale / min_scale filtering", () => {
  const app = createApp(createMockFetcher());

  async function callGetEarthquakes(args: Record<string, unknown>) {
    const res = await app.request("/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "get_earthquakes", arguments: args },
      }),
    });
    const json = (await res.json()) as {
      result: { content: Array<{ text: string }> };
    };
    return json.result.content[0]!.text;
  }

  it("treats minScale=0 / min_scale=0 as unfiltered instead of clamping up to 1", async () => {
    const restRes = await app.request("/v1/earthquakes?limit=10&minScale=0");
    expect(restRes.status).toBe(200);
    const restData = (await restRes.json()) as {
      count: number;
      minScale?: number;
      earthquakes: Array<{ eventId: string }>;
    };
    expect(restData.minScale).toBeUndefined();
    expect(restData.count).toBe(6);
    expect(restData.earthquakes.some((q) => q.eventId === "20261130121430")).toBe(true);

    const mcpText = await callGetEarthquakes({ limit: 10, min_scale: 0 });
    expect(mcpText).not.toContain("震度1以上");
    expect(mcpText).toContain("アリューシャン列島");
  });

  it("supports JMA half-step upper scales (5+, 5強, 5.5) across REST JSON, Markdown, and MCP", async () => {
    for (const query of ["minScale=5%2B", "minScale=5%E5%BC%B7", "minScale=5.5", "min_scale=%EF%BC%95%E5%BC%B7"]) {
      const res = await app.request(`/v1/earthquakes?limit=10&${query}`);
      expect(res.status).toBe(200);
      const data = (await res.json()) as {
        count: number;
        minScale?: number;
        earthquakes: Array<{ eventId: string }>;
      };
      expect(data.minScale).toBe(5.5);
      expect(data.earthquakes.map((q) => q.eventId)).toEqual(["20261201055948"]);
    }

    const mdRes = await app.request("/v1/earthquakes?limit=10&minScale=5%2B&format=md");
    expect(mdRes.status).toBe(200);
    const md = await mdRes.text();
    expect(md).toContain("震度5強以上");
    expect(md).toContain("石川県能登地方");
    expect(md).not.toContain("岩手県沖");

    for (const minScaleArg of [5.5, "5+", "5強", "震度5強"]) {
      const mcpText = await callGetEarthquakes({ limit: 10, min_scale: minScaleArg });
      expect(mcpText).toContain("震度5強以上");
      expect(mcpText).toContain("石川県能登地方");
      expect(mcpText).not.toContain("岩手県沖");
    }
  });

  it("publishes an MCP min_scale schema accepting both 0..7 numbers and scale strings", async () => {
    const res = await app.request("/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
    });
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      result: {
        tools: Array<{
          name: string;
          inputSchema: { properties?: Record<string, unknown> };
        }>;
      };
    };
    const eqTool = json.result.tools.find((t) => t.name === "get_earthquakes");
    expect(eqTool?.inputSchema.properties?.min_scale).toEqual({
      oneOf: [
        { type: "number", minimum: 0, maximum: 7 },
        { type: "string" },
      ],
    });
  });

  it("normalizes edge cases in parseMinScale and formatMinScaleLabel safely", () => {
    expect(parseMinScale("5-")).toBe(5);
    expect(parseMinScale("5\u2212")).toBe(5);
    expect(parseMinScale("5弱")).toBe(5);
    expect(parseMinScale("震度 5強")).toBe(5.5);
    expect(parseMinScale("6-")).toBe(6);
    expect(parseMinScale("6+")).toBe(6.5);
    expect(parseMinScale("6強")).toBe(6.5);
    expect(parseMinScale("9")).toBe(7);
    expect(parseMinScale("-1")).toBe(0);
    expect(parseMinScale("toString")).toBe(0);
    expect(formatMinScaleLabel(5)).toBe("5弱");
    expect(formatMinScaleLabel(5.5)).toBe("5強");
    expect(formatMinScaleLabel(6)).toBe("6弱");
    expect(formatMinScaleLabel(6.5)).toBe("6強");
    expect(formatMinScaleLabel(3)).toBe("3");
  });
});
