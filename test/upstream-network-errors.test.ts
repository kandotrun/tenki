import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/index.js";
import { clearAreaMemoryCache, fetchJmaJson, JmaUpstreamError, type FetchLike } from "../src/jma.js";
import { createMockFetcher } from "./fixtures.js";

const networkFailure: FetchLike = (async () => {
  throw new TypeError("fetch failed: connect ECONNRESET 203.0.113.9:443");
}) as FetchLike;

const brokenBody: FetchLike = (async () =>
  ({
    ok: true,
    status: 200,
    text: async () => {
      throw new TypeError("Network connection lost");
    },
  }) as unknown as Response) as FetchLike;

describe("upstream network failures", () => {
  beforeEach(() => {
    clearAreaMemoryCache();
  });

  it("wraps a rejected fetch into JmaUpstreamError(502) without leaking transport details", async () => {
    const err = (await fetchJmaJson("https://example.test/x.json", 60, networkFailure).catch((e: unknown) => e)) as JmaUpstreamError;
    expect(err).toBeInstanceOf(JmaUpstreamError);
    expect(err.status).toBe(502);
    expect(err.message).not.toContain("203.0.113.9");
  });

  it("wraps a failed response body read into JmaUpstreamError(502)", async () => {
    const err = (await fetchJmaJson("https://example.test/x.json", 60, brokenBody).catch((e: unknown) => e)) as JmaUpstreamError;
    expect(err).toBeInstanceOf(JmaUpstreamError);
    expect(err.status).toBe(502);
  });

  it("REST returns 502 'Upstream JMA API error' instead of a raw 500 when JMA is unreachable", async () => {
    const app = createApp(networkFailure);
    const res = await app.request("/v1/earthquakes");
    expect(res.status).toBe(502);
    const body = (await res.json()) as { error: string; status: number };
    expect(body.error).toBe("Upstream JMA API error");
    expect(body.status).toBe(502);
  });

  it("MCP tools report the Japanese upstream-error guidance when JMA is unreachable", async () => {
    const app = createApp(networkFailure);
    const res = await app.request("/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "get_earthquakes", arguments: {} },
      }),
    });
    const text = JSON.stringify(await res.json());
    expect(text).toContain("気象庁API取得エラー (502)");
    expect(text).not.toContain("ECONNRESET");
  });

  it("still serves normal requests with a healthy fetcher", async () => {
    const app = createApp(createMockFetcher());
    const res = await app.request("/v1/earthquakes");
    expect(res.status).toBe(200);
  });
});
