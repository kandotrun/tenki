import { Hono } from "hono";
import { cors } from "hono/cors";
import { AreaNotFoundError, resolveArea, searchAreas } from "./area.js";
import { parseMinScale } from "./codes.js";
import { DOCS_HTML } from "./docs.js";
import {
  ForecastDaysMode,
  formatAreasMarkdown,
  formatEarthquakesMarkdown,
  formatForecastMarkdown,
  formatOverviewMarkdown,
  formatWarningsMarkdown,
  parseEarthquakes,
  parseForecast,
  parseOverview,
  parseWarnings,
} from "./format.js";
import {
  FetchLike,
  fetchAreaMaster,
  fetchForecast,
  fetchOverview,
  fetchQuakeList,
  fetchWarnings,
  JMA_BASE,
  JmaUpstreamError,
} from "./jma.js";
import { handleMcpRequest, MCP_TOOLS } from "./mcp.js";
import { SKILL_MARKDOWN, SKILL_NAME, SKILL_URI, SKILL_URL } from "./skill.js";

function wantsMarkdown(url: string, acceptHeader?: string): boolean {
  const parsed = new URL(url);
  const format = parsed.searchParams.get("format")?.toLowerCase();
  if (format === "md" || format === "markdown") return true;
  if (format === "json") return false;
  return Boolean(acceptHeader?.toLowerCase().includes("text/markdown"));
}

function wantsJson(acceptHeader?: string): boolean {
  if (!acceptHeader) return false;
  const lower = acceptHeader.toLowerCase();
  return lower.includes("application/json") && !lower.includes("text/html");
}

function parseIntParam(
  raw: string | undefined,
  defaultValue: number,
  min: number,
  max: number,
): number {
  if (!raw) return defaultValue;
  const n = Number(raw);
  if (!Number.isFinite(n)) return defaultValue;
  return Math.max(min, Math.min(max, Math.trunc(n)));
}

export function createApp(fetcher: FetchLike = fetch) {
  const app = new Hono();

  app.use(
    "*",
    cors({
      origin: "*",
      allowMethods: ["GET", "POST", "HEAD", "OPTIONS", "DELETE"],
      allowHeaders: [
        "Content-Type",
        "Accept",
        "Mcp-Session-Id",
        "MCP-Protocol-Version",
      ],
      exposeHeaders: ["Mcp-Session-Id", "MCP-Protocol-Version"],
    }),
  );

  app.get("/", (c) => {
    if (wantsJson(c.req.header("Accept"))) {
      return c.json({
        service: "tenki.2-38.com",
        description:
          "Japan Meteorological Agency (気象庁) official weather, warnings & earthquakes REST API + SEP-2640 read-only MCP server",
        upstream: `${JMA_BASE}/`,
        mcp: "https://tenki.2-38.com/mcp",
        discovery: "https://tenki.2-38.com/.well-known/mcp.json",
        skill: SKILL_URL,
        repository: "https://github.com/kandotrun/tenki",
        endpoints: [
          "GET /v1/forecast?area=東京&days=all&format=md",
          "GET /v1/overview?area=東京&format=md",
          "GET /v1/warnings?area=東京&format=md",
          "GET /v1/earthquakes?limit=10&minScale=1&format=md",
          "GET /v1/areas?q=広島",
          "POST /mcp",
          "GET /skill.md",
          "GET /.well-known/mcp.json",
          "GET /health",
        ],
      });
    }
    return c.html(DOCS_HTML);
  });

  app.get("/health", (c) =>
    c.json({
      ok: true,
      service: "tenki.2-38.com",
      upstream: `${JMA_BASE}/`,
    }),
  );

  app.get("/skill.md", (c) =>
    c.text(SKILL_MARKDOWN, 200, {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    }),
  );

  app.get("/SKILL.md", (c) =>
    c.text(SKILL_MARKDOWN, 200, {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    }),
  );

  app.get("/.well-known/mcp.json", (c) =>
    c.json(
      {
        name: "tenki",
        description:
          "気象庁公式 JSON API の天気予報・週間予報・天気概況・警報注意報・地震情報を返す読み取り専用 MCP サーバー",
        endpoint: "https://tenki.2-38.com/mcp",
        transport: "streamable-http",
        auth: "none",
        readOnly: true,
        extensions: ["io.modelcontextprotocol/skills"],
        skills: [
          {
            name: SKILL_NAME,
            uri: SKILL_URI,
            url: SKILL_URL,
          },
        ],
        feedback: {
          url: "https://kan.2-38.com/feedback",
          skillUrl: "https://kan.2-38.com/SKILL.md",
          mcpEndpoint: "https://kan.2-38.com/mcp",
          project: "kandotrun/tenki",
        },
        repository: "https://github.com/kandotrun/tenki",
        tools: MCP_TOOLS.map((t) => ({
          name: t.name,
          description: t.description,
        })),
      },
      200,
      { "Cache-Control": "public, max-age=3600" },
    ),
  );

  app.get("/v1/forecast", async (c) => {
    const areaQuery = (c.req.query("area") ?? c.req.query("code") ?? "").trim();
    if (!areaQuery) {
      return c.json(
        { error: "Missing required query parameter: area (or code)" },
        400,
      );
    }
    const rawDays = (c.req.query("days") ?? "all").toLowerCase();
    const days: ForecastDaysMode =
      rawDays === "short" || rawDays === "weekly" || rawDays === "all"
        ? rawDays
        : "all";

    const master = await fetchAreaMaster(fetcher);
    const resolved = resolveArea(master, areaQuery);
    const raw = await fetchForecast(resolved.officeCode, fetcher);
    const parsed = parseForecast(resolved, raw);

    if (wantsMarkdown(c.req.url, c.req.header("Accept"))) {
      return c.text(formatForecastMarkdown(parsed, days), 200, {
        "Content-Type": "text/markdown; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      });
    }

    const body =
      days === "short"
        ? { ...parsed, weekly: undefined }
        : days === "weekly"
          ? { ...parsed, shortTerm: undefined }
          : parsed;
    return c.json(body, 200, { "Cache-Control": "public, max-age=300" });
  });

  app.get("/v1/overview", async (c) => {
    const areaQuery = (c.req.query("area") ?? c.req.query("code") ?? "").trim();
    if (!areaQuery) {
      return c.json(
        { error: "Missing required query parameter: area (or code)" },
        400,
      );
    }

    const master = await fetchAreaMaster(fetcher);
    const resolved = resolveArea(master, areaQuery);
    const raw = await fetchOverview(resolved.officeCode, fetcher);
    const parsed = parseOverview(resolved, raw);

    if (wantsMarkdown(c.req.url, c.req.header("Accept"))) {
      return c.text(formatOverviewMarkdown(parsed), 200, {
        "Content-Type": "text/markdown; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      });
    }
    return c.json(parsed, 200, { "Cache-Control": "public, max-age=300" });
  });

  app.get("/v1/warnings", async (c) => {
    const areaQuery = (c.req.query("area") ?? c.req.query("code") ?? "").trim();
    if (!areaQuery) {
      return c.json(
        { error: "Missing required query parameter: area (or code)" },
        400,
      );
    }

    const master = await fetchAreaMaster(fetcher);
    const resolved = resolveArea(master, areaQuery);
    const raw = await fetchWarnings(resolved.officeCode, fetcher);
    const parsed = parseWarnings(resolved, raw, master);

    if (wantsMarkdown(c.req.url, c.req.header("Accept"))) {
      return c.text(formatWarningsMarkdown(parsed), 200, {
        "Content-Type": "text/markdown; charset=utf-8",
        "Cache-Control": "public, max-age=120",
      });
    }
    return c.json(parsed, 200, { "Cache-Control": "public, max-age=120" });
  });

  app.get("/v1/earthquakes", async (c) => {
    const limit = parseIntParam(c.req.query("limit"), 10, 1, 30);
    const minScaleRaw = c.req.query("minScale") ?? c.req.query("min_scale");
    const minScale = parseMinScale(minScaleRaw);

    const raw = await fetchQuakeList(fetcher);
    const earthquakes = parseEarthquakes(raw, { limit, minScale });

    if (wantsMarkdown(c.req.url, c.req.header("Accept"))) {
      return c.text(formatEarthquakesMarkdown(earthquakes, minScale), 200, {
        "Content-Type": "text/markdown; charset=utf-8",
        "Cache-Control": "public, max-age=60",
      });
    }
    return c.json(
      {
        source: "気象庁 (JMA)",
        count: earthquakes.length,
        minScale: minScale || undefined,
        earthquakes,
      },
      200,
      { "Cache-Control": "public, max-age=60" },
    );
  });

  app.get("/v1/areas", async (c) => {
    const q = c.req.query("q")?.trim();
    const limit = q
      ? parseIntParam(c.req.query("limit"), 30, 1, 30)
      : parseIntParam(c.req.query("limit"), 60, 1, 60);

    const master = await fetchAreaMaster(fetcher);
    const areas = searchAreas(master, q || undefined, limit);

    if (wantsMarkdown(c.req.url, c.req.header("Accept"))) {
      return c.text(formatAreasMarkdown(areas, q || undefined), 200, {
        "Content-Type": "text/markdown; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      });
    }
    return c.json(
      {
        query: q || undefined,
        count: areas.length,
        areas,
      },
      200,
      { "Cache-Control": "public, max-age=3600" },
    );
  });

  app.post("/mcp", async (c) => handleMcpRequest(c.req.raw, fetcher));
  app.get("/mcp", (c) =>
    c.text("Method Not Allowed. Use POST /mcp for Streamable HTTP JSON-RPC.", 405, {
      Allow: "POST, OPTIONS, DELETE",
    }),
  );
  app.delete("/mcp", () => new Response(null, { status: 204 }));

  app.onError((err, c) => {
    if (err instanceof AreaNotFoundError) {
      return c.json({ error: err.message, query: err.query }, 404);
    }
    if (err instanceof JmaUpstreamError) {
      return c.json(
        { error: "Upstream JMA API error", status: err.status },
        502,
      );
    }
    return c.json(
      { error: err instanceof Error ? err.message : "Internal Server Error" },
      500,
    );
  });

  return app;
}

const app = createApp();
export default app;
