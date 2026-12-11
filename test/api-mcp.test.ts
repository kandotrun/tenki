import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/index.js";
import { clearAreaMemoryCache } from "../src/jma.js";
import { SKILL_MARKDOWN, SKILL_URI } from "../src/skill.js";
import { createMockFetcher } from "./fixtures.js";

const SKILL_FILE_PATH = resolve(process.cwd(), "skills/tenki-mcp/SKILL.md");

describe("REST API & SEP-2640 MCP Server", () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    clearAreaMemoryCache();
    app = createApp(createMockFetcher());
  });

  async function postMcp(
    body: unknown,
    accept = "application/json, text/event-stream",
  ) {
    return app.request("/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: accept,
      },
      body: JSON.stringify(body),
    });
  }

  it("keeps skills/tenki-mcp/SKILL.md byte-for-byte identical to src/skill.ts and /skill.md", async () => {
    const diskBytes = readFileSync(SKILL_FILE_PATH, "utf8");
    expect(SKILL_MARKDOWN).toBe(diskBytes);

    const res1 = await app.request("/skill.md");
    expect(res1.status).toBe(200);
    expect(res1.headers.get("content-type")).toContain("text/markdown");
    expect(await res1.text()).toBe(diskBytes);

    const res2 = await app.request("/SKILL.md");
    expect(res2.status).toBe(200);
    expect(await res2.text()).toBe(diskBytes);
  });

  it("serves HTML docs, JSON index, health, and .well-known/mcp.json with open CORS", async () => {
    const htmlRes = await app.request("/");
    expect(htmlRes.status).toBe(200);
    expect(htmlRes.headers.get("access-control-allow-origin")).toBe("*");
    const html = await htmlRes.text();
    expect(html).toContain("tenki.2-38.com");
    expect(html).toContain("SEP-2640");
    expect(html).toContain("npx skills add kandotrun/tenki");
    expect(html).toContain("AIエージェントにそのまま貼る導入プロンプト");

    const jsonRes = await app.request("/", {
      headers: { Accept: "application/json" },
    });
    expect(jsonRes.status).toBe(200);
    const dir = (await jsonRes.json()) as { mcp: string; skill: string };
    expect(dir.mcp).toBe("https://tenki.2-38.com/mcp");
    expect(dir.skill).toBe("https://tenki.2-38.com/skill.md");

    const healthRes = await app.request("/health");
    expect(healthRes.status).toBe(200);
    expect(await healthRes.json()).toEqual({
      ok: true,
      service: "tenki.2-38.com",
      upstream: "https://www.jma.go.jp/bosai/",
    });

    const wellKnown = (await (await app.request("/.well-known/mcp.json")).json()) as {
      endpoint: string;
      transport: string;
      auth: string;
      readOnly: boolean;
      extensions: string[];
      skills: Array<{ name: string; uri: string; url: string }>;
      tools: Array<{ name: string }>;
    };
    expect(wellKnown.endpoint).toBe("https://tenki.2-38.com/mcp");
    expect(wellKnown.transport).toBe("streamable-http");
    expect(wellKnown.auth).toBe("none");
    expect(wellKnown.readOnly).toBe(true);
    expect(wellKnown.extensions).toContain("io.modelcontextprotocol/skills");
    expect(wellKnown.skills[0]).toEqual({
      name: "tenki-mcp",
      uri: SKILL_URI,
      url: "https://tenki.2-38.com/skill.md",
    });
    expect(wellKnown.tools).toHaveLength(5);
  });

  it("serves all /v1/* REST endpoints in JSON and Markdown", async () => {
    const fJson = await app.request("/v1/forecast?area=%E6%9D%B1%E4%BA%AC&days=short");
    expect(fJson.status).toBe(200);
    const fData = (await fJson.json()) as { shortTerm: unknown[]; weekly?: unknown };
    expect(fData.shortTerm).toHaveLength(3);
    expect(fData.weekly).toBeUndefined();

    const fMd = await app.request("/v1/forecast?code=130000", {
      headers: { Accept: "text/markdown" },
    });
    expect(fMd.status).toBe(200);
    expect(fMd.headers.get("content-type")).toContain("text/markdown");
    expect(await fMd.text()).toContain("東京都 東京地方");

    const oRes = await app.request("/v1/overview?area=tokyo&format=md");
    expect(oRes.status).toBe(200);
    expect(await oRes.text()).toContain("天気概況");

    const wRes = await app.request("/v1/warnings?area=%E5%8F%B0%E6%9D%B1%E5%8C%BA");
    expect(wRes.status).toBe(200);
    const wData = (await wRes.json()) as { active: Array<{ code: string }> };
    expect(wData.active.map((x) => x.code)).toEqual(["33", "43", "03", "14"]);

    const qRes = await app.request("/v1/earthquakes?limit=5&minScale=3");
    expect(qRes.status).toBe(200);
    const qData = (await qRes.json()) as { count: number };
    expect(qData.count).toBe(4);

    const aRes = await app.request("/v1/areas?q=%E5%BA%83%E5%B3%B6");
    expect(aRes.status).toBe(200);
    const aData = (await aRes.json()) as { count: number; areas: Array<{ code: string }> };
    expect(aData.count).toBeGreaterThanOrEqual(2);
    expect(aData.areas.some((a) => a.code === "340000")).toBe(true);

    // Error handling
    expect((await app.request("/v1/forecast")).status).toBe(400);
    expect((await app.request("/v1/forecast?area=unknown_xyz")).status).toBe(404);
  });

  it("handles MCP initialize, server/discover, and keeps tools/list <= 1,800 chars", async () => {
    const initRes = await postMcp(
      {
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "test", version: "1.0" } },
      },
      "application/json",
    );
    expect(initRes.status).toBe(200);
    const initJson = (await initRes.json()) as {
      result: {
        capabilities: { extensions: Record<string, unknown> };
        instructions: string;
      };
    };
    expect(initJson.result.capabilities.extensions["io.modelcontextprotocol/skills"]).toEqual({});
    expect(initJson.result.instructions).toContain(SKILL_URI);

    const discRes = await postMcp({ jsonrpc: "2.0", id: 2, method: "server/discover" });
    const discJson = (await discRes.json()) as {
      result: { supportedVersions: string[]; ttlMs: number; cacheScope: string };
    };
    expect(discJson.result.supportedVersions).toContain("2025-11-25");
    expect(discJson.result.ttlMs).toBe(3600000);
    expect(discJson.result.cacheScope).toBe("public");

    const toolsRes = await postMcp({ jsonrpc: "2.0", id: 3, method: "tools/list" });
    const toolsJson = (await toolsRes.json()) as {
      result: { tools: Array<{ name: string; annotations: { readOnlyHint: boolean; openWorldHint: boolean } }> };
    };
    expect(toolsJson.result.tools).toHaveLength(5);
    for (const tool of toolsJson.result.tools) {
      expect(tool.annotations).toEqual({ readOnlyHint: true, openWorldHint: true });
    }
    const serializedToolsLen = JSON.stringify(toolsJson.result).length;
    expect(serializedToolsLen).toBeLessThanOrEqual(1800);
  });

  it("implements SEP-2640 skills/list, skills/get, resources/list, and resources/read with valid SHA-256", async () => {
    const diskBytes = readFileSync(SKILL_FILE_PATH);
    const expectedDigest = `sha256:${createHash("sha256").update(diskBytes).digest("hex")}`;

    const listRes = await postMcp({ jsonrpc: "2.0", id: 10, method: "skills/list" });
    const listJson = (await listRes.json()) as {
      result: {
        resultType: string;
        ttlMs: number;
        cacheScope: string;
        skills: Array<{
          uri: string;
          frontmatter: { name: string };
          resources: Array<{ uri: string; digest: string; size: number }>;
        }>;
      };
    };
    expect(listJson.result.resultType).toBe("complete");
    expect(listJson.result.ttlMs).toBe(3600000);
    expect(listJson.result.cacheScope).toBe("public");
    expect(listJson.result.skills[0].uri).toBe(SKILL_URI);
    expect(listJson.result.skills[0].frontmatter.name).toBe("tenki-mcp");
    expect(listJson.result.skills[0].resources[0]).toEqual({
      uri: SKILL_URI,
      digest: expectedDigest,
      size: diskBytes.byteLength,
    });

    const getOk = (await (
      await postMcp({ jsonrpc: "2.0", id: 11, method: "skills/get", params: { uri: SKILL_URI } })
    ).json()) as { result: { resultType: string; skill: { uri: string } } };
    expect(getOk.result.resultType).toBe("complete");
    expect(getOk.result.skill.uri).toBe(SKILL_URI);

    const getMiss = (await (
      await postMcp({ jsonrpc: "2.0", id: 12, method: "skills/get", params: { uri: "skill://missing/SKILL.md" } })
    ).json()) as { error: { code: number } };
    expect(getMiss.error.code).toBe(-32002);

    const rList = (await (
      await postMcp({ jsonrpc: "2.0", id: 13, method: "resources/list" })
    ).json()) as { result: { resources: Array<{ uri: string }>; ttlMs: number; cacheScope: string } };
    expect(rList.result.resources[0].uri).toBe(SKILL_URI);
    expect(rList.result.ttlMs).toBe(3600000);

    const rRead = (await (
      await postMcp({ jsonrpc: "2.0", id: 14, method: "resources/read", params: { uri: SKILL_URI } })
    ).json()) as { result: { contents: Array<{ text: string; mimeType: string }> } };
    expect(rRead.result.contents[0].mimeType).toBe("text/markdown");
    expect(rRead.result.contents[0].text).toBe(diskBytes.toString("utf8"));

    const rMiss = (await (
      await postMcp({ jsonrpc: "2.0", id: 15, method: "resources/read", params: { uri: "skill://nope" } })
    ).json()) as { error: { code: number } };
    expect(rMiss.error.code).toBe(-32002);
  });

  it("executes all 5 MCP tools returning compact Markdown without structuredContent", async () => {
    const call = async (name: string, args: Record<string, unknown>) => {
      const res = await postMcp({
        jsonrpc: "2.0",
        id: name,
        method: "tools/call",
        params: { name, arguments: args },
      });
      const json = (await res.json()) as {
        result: { content: Array<{ type: string; text: string }>; structuredContent?: unknown; isError?: boolean };
      };
      expect(json.result.structuredContent).toBeUndefined();
      expect(json.result.isError).toBeUndefined();
      expect(json.result.content).toHaveLength(1);
      expect(json.result.content[0].type).toBe("text");
      return json.result.content[0].text;
    };

    const forecast = await call("get_forecast", { area: "東京" });
    expect(forecast).toContain("東京都 東京地方");
    expect(forecast.length).toBeLessThanOrEqual(750);

    const warnings = await call("get_warnings", { area: "東京" });
    expect(warnings).toContain("発表なし");
    expect(warnings.length).toBeLessThanOrEqual(350);

    const overview = await call("get_overview", { area: "東京" });
    expect(overview).toContain("天気概況");

    const quakes = await call("get_earthquakes", { limit: 5 });
    expect(quakes).toContain("最新の地震情報");
    expect(quakes.length).toBeLessThanOrEqual(500);

    const areas = await call("list_areas", { query: "広島" });
    expect(areas).toContain("340000");
    expect(areas.length).toBeLessThanOrEqual(400);
  });

  it("handles notifications (202), unknown methods (-32601), and GET/DELETE /mcp", async () => {
    const notif = await postMcp({ jsonrpc: "2.0", method: "notifications/initialized" });
    expect(notif.status).toBe(202);

    const unknown = (await (
      await postMcp({ jsonrpc: "2.0", id: 99, method: "nope/method" })
    ).json()) as { error: { code: number } };
    expect(unknown.error.code).toBe(-32601);

    expect((await app.request("/mcp", { method: "GET" })).status).toBe(405);
    expect((await app.request("/mcp", { method: "DELETE" })).status).toBe(204);
  });
});
