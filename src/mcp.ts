import { AreaNotFoundError, resolveArea, searchAreas } from "./area.js";
import { parseMinScale } from "./codes.js";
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
  JmaUpstreamError,
} from "./jma.js";
import {
  getSkillIntegrity,
  SKILL_CACHE_SCOPE,
  SKILL_FRONTMATTER,
  SKILL_MARKDOWN,
  SKILL_NAME,
  SKILL_TTL_MS,
  SKILL_URI,
} from "./skill.js";

export const MCP_SUPPORTED_VERSIONS = [
  "2025-11-25",
  "2025-06-18",
  "2025-03-26",
] as const;

export const MCP_SERVER_INFO = {
  name: "tenki",
  version: "1.0.0",
} as const;

export const MCP_CAPABILITIES = {
  tools: {},
  resources: {},
  extensions: {
    "io.modelcontextprotocol/skills": {},
  },
} as const;

export const MCP_INSTRUCTIONS =
  "気象庁公式の天気・警報・地震MCP。使い方は skill://tenki-mcp/SKILL.md を参照。";

export const MCP_TOOLS = [
  {
    name: "get_forecast",
    description: "気象庁の3日間＋週間天気予報（天気・気温・降水確率・風）を取得",
    inputSchema: {
      type: "object",
      properties: {
        area: { type: "string", description: "都道府県・市区町村・ローマ字・コード" },
        days: { type: "string", enum: ["short", "weekly", "all"] },
      },
      required: ["area"],
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: "get_warnings",
    description: "気象庁の発表中・継続中の特別警報・警報・注意報を取得",
    inputSchema: {
      type: "object",
      properties: {
        area: { type: "string", description: "都道府県・市区町村・ローマ字・コード" },
      },
      required: ["area"],
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: "get_overview",
    description: "気象庁の天気概況（気象台解説文）を取得",
    inputSchema: {
      type: "object",
      properties: {
        area: { type: "string", description: "都道府県・市区町村・ローマ字・コード" },
      },
      required: ["area"],
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: "get_earthquakes",
    description: "気象庁の最新地震情報（震源・最大震度・M、重複除去済）を取得",
    inputSchema: {
      type: "object",
      properties: {
        limit: { type: "integer", minimum: 1, maximum: 20 },
        min_scale: {
          oneOf: [
            { type: "number", minimum: 0, maximum: 7 },
            { type: "string" },
          ],
        },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: "list_areas",
    description: "日本の地名・ローマ字から気象庁の地域コードを検索",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        limit: { type: "integer", minimum: 1, maximum: 30 },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
] as const;

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
}

function ok(id: string | number | null, result: unknown): JsonRpcResponse {
  return { jsonrpc: "2.0", id, result };
}

function err(
  id: string | number | null,
  code: number,
  message: string,
  data?: unknown,
): JsonRpcResponse {
  return {
    jsonrpc: "2.0",
    id,
    error: data === undefined ? { code, message } : { code, message, data },
  };
}

function toolText(
  text: string,
  isError = false,
): { content: Array<{ type: "text"; text: string }>; isError?: boolean } {
  return isError
    ? { content: [{ type: "text", text }], isError: true }
    : { content: [{ type: "text", text }] };
}

function clampInt(
  value: unknown,
  defaultValue: number,
  min: number,
  max: number,
): number {
  if (value === undefined || value === null || value === "") return defaultValue;
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return defaultValue;
  return Math.max(min, Math.min(max, Math.trunc(n)));
}

async function buildSkillDescriptor() {
  const { digest, size } = await getSkillIntegrity();
  return {
    uri: SKILL_URI,
    frontmatter: SKILL_FRONTMATTER,
    resources: [
      {
        uri: SKILL_URI,
        digest,
        size,
      },
    ],
  };
}

async function callTool(
  name: string,
  args: Record<string, unknown>,
  fetcher: FetchLike,
): Promise<{ content: Array<{ type: "text"; text: string }>; isError?: boolean }> {
  try {
    switch (name) {
      case "get_forecast": {
        const areaQuery = typeof args.area === "string" ? args.area.trim() : "";
        if (!areaQuery) {
          return toolText("エラー: `area` パラメータを指定してください（例: \"東京\", \"広島市\"）。", true);
        }
        const rawDays = typeof args.days === "string" ? args.days : "all";
        const days: ForecastDaysMode =
          rawDays === "short" || rawDays === "weekly" || rawDays === "all"
            ? rawDays
            : "all";
        const master = await fetchAreaMaster(fetcher);
        const resolved = resolveArea(master, areaQuery);
        const raw = await fetchForecast(resolved.officeCode, fetcher);
        const parsed = parseForecast(resolved, raw);
        return toolText(formatForecastMarkdown(parsed, days));
      }

      case "get_warnings": {
        const areaQuery = typeof args.area === "string" ? args.area.trim() : "";
        if (!areaQuery) {
          return toolText("エラー: `area` パラメータを指定してください（例: \"東京\", \"台東区\"）。", true);
        }
        const master = await fetchAreaMaster(fetcher);
        const resolved = resolveArea(master, areaQuery);
        const raw = await fetchWarnings(resolved.officeCode, fetcher);
        const parsed = parseWarnings(resolved, raw, master);
        return toolText(formatWarningsMarkdown(parsed));
      }

      case "get_overview": {
        const areaQuery = typeof args.area === "string" ? args.area.trim() : "";
        if (!areaQuery) {
          return toolText("エラー: `area` パラメータを指定してください（例: \"東京\", \"広島\"）。", true);
        }
        const master = await fetchAreaMaster(fetcher);
        const resolved = resolveArea(master, areaQuery);
        const raw = await fetchOverview(resolved.officeCode, fetcher);
        const parsed = parseOverview(resolved, raw);
        return toolText(formatOverviewMarkdown(parsed));
      }

      case "get_earthquakes": {
        const limit = clampInt(args.limit, 5, 1, 20);
        const minScale = parseMinScale(args.min_scale);
        const raw = await fetchQuakeList(fetcher);
        const parsed = parseEarthquakes(raw, { limit, minScale });
        return toolText(formatEarthquakesMarkdown(parsed, minScale));
      }

      case "list_areas": {
        const query = typeof args.query === "string" ? args.query.trim() : "";
        const limit = clampInt(args.limit, 15, 1, 30);
        const master = await fetchAreaMaster(fetcher);
        const hits = searchAreas(master, query || undefined, limit);
        return toolText(formatAreasMarkdown(hits, query || undefined));
      }

      default:
        return toolText(`未知のツールです: ${name}`, true);
    }
  } catch (error) {
    if (error instanceof AreaNotFoundError) {
      return toolText(error.message, true);
    }
    if (error instanceof JmaUpstreamError) {
      return toolText(`気象庁API取得エラー (${error.status}): しばらくしてから再試行してください。`, true);
    }
    const msg = error instanceof Error ? error.message : String(error);
    return toolText(`エラー: ${msg}`, true);
  }
}

async function handleSingleRpc(
  req: JsonRpcRequest,
  fetcher: FetchLike,
): Promise<JsonRpcResponse | null> {
  if (req?.id != null && typeof req.id !== "string" && typeof req.id !== "number") {
    return err(null, -32600, "Invalid Request: invalid id");
  }
  if (!req || typeof req !== "object" || req.jsonrpc !== "2.0" || typeof req.method !== "string") {
    return err(req?.id ?? null, -32600, "Invalid Request");
  }

  const isNotification = req.id === undefined;
  const id = req.id ?? null;
  const params = (req.params && typeof req.params === "object" ? req.params : {}) as Record<
    string,
    unknown
  >;

  if (req.method === "notifications/initialized" || req.method === "notifications/cancelled") {
    return null;
  }

  if (isNotification && req.method.startsWith("notifications/")) {
    return null;
  }

  switch (req.method) {
    case "initialize": {
      const requested = typeof params.protocolVersion === "string" ? params.protocolVersion : "";
      const protocolVersion = (MCP_SUPPORTED_VERSIONS as readonly string[]).includes(requested)
        ? requested
        : requested === "2024-11-05"
          ? "2024-11-05"
          : MCP_SUPPORTED_VERSIONS[0];
      return ok(id, {
        protocolVersion,
        capabilities: MCP_CAPABILITIES,
        serverInfo: MCP_SERVER_INFO,
        instructions: MCP_INSTRUCTIONS,
      });
    }

    case "server/discover": {
      return ok(id, {
        supportedVersions: [...MCP_SUPPORTED_VERSIONS],
        capabilities: MCP_CAPABILITIES,
        instructions: MCP_INSTRUCTIONS,
        ttlMs: SKILL_TTL_MS,
        cacheScope: SKILL_CACHE_SCOPE,
      });
    }

    case "ping": {
      return ok(id, {});
    }

    case "tools/list": {
      return ok(id, { tools: MCP_TOOLS });
    }

    case "tools/call": {
      const toolName = typeof params.name === "string" ? params.name : "";
      if (!toolName) {
        return err(id, -32602, "Invalid params: missing tool name");
      }
      const toolArgs =
        params.arguments && typeof params.arguments === "object"
          ? (params.arguments as Record<string, unknown>)
          : {};
      const result = await callTool(toolName, toolArgs, fetcher);
      return ok(id, result);
    }

    case "skills/list": {
      const skill = await buildSkillDescriptor();
      return ok(id, {
        resultType: "complete",
        skills: [skill],
        ttlMs: SKILL_TTL_MS,
        cacheScope: SKILL_CACHE_SCOPE,
      });
    }

    case "skills/get": {
      const uri = typeof params.uri === "string" ? params.uri : "";
      if (uri !== SKILL_URI) {
        return err(id, -32002, `Skill not found: ${uri}`);
      }
      const skill = await buildSkillDescriptor();
      return ok(id, {
        resultType: "complete",
        skill,
        ttlMs: SKILL_TTL_MS,
        cacheScope: SKILL_CACHE_SCOPE,
      });
    }

    case "resources/list": {
      return ok(id, {
        resources: [
          {
            uri: SKILL_URI,
            name: SKILL_NAME,
            description: SKILL_FRONTMATTER.description,
            mimeType: "text/markdown",
          },
        ],
        ttlMs: SKILL_TTL_MS,
        cacheScope: SKILL_CACHE_SCOPE,
      });
    }

    case "resources/read": {
      const uri = typeof params.uri === "string" ? params.uri : "";
      if (uri !== SKILL_URI) {
        return err(id, -32002, `Resource not found: ${uri}`);
      }
      return ok(id, {
        contents: [
          {
            uri: SKILL_URI,
            mimeType: "text/markdown",
            text: SKILL_MARKDOWN,
          },
        ],
        ttlMs: SKILL_TTL_MS,
        cacheScope: SKILL_CACHE_SCOPE,
      });
    }

    default:
      return isNotification ? null : err(id, -32601, `Method not found: ${req.method}`);
  }
}

export async function handleMcpRequest(
  request: Request,
  fetcher: FetchLike = fetch,
): Promise<Response> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return new Response(
      JSON.stringify(err(null, -32700, "Parse error")),
      {
        status: 400,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "MCP-Protocol-Version": MCP_SUPPORTED_VERSIONS[0],
        },
      },
    );
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json; charset=utf-8",
    "MCP-Protocol-Version":
      request.headers.get("MCP-Protocol-Version") ?? MCP_SUPPORTED_VERSIONS[0],
  };

  if (Array.isArray(payload)) {
    if (payload.length === 0) {
      return new Response(JSON.stringify(err(null, -32600, "Invalid Request")), {
        status: 400,
        headers,
      });
    }
    const responses = (
      await Promise.all(
        payload.map((item) => handleSingleRpc(item as JsonRpcRequest, fetcher)),
      )
    ).filter((r): r is JsonRpcResponse => r !== null);

    if (responses.length === 0) {
      return new Response(null, { status: 202, headers });
    }
    return new Response(JSON.stringify(responses), { status: 200, headers });
  }

  const response = await handleSingleRpc(payload as JsonRpcRequest, fetcher);
  if (response === null) {
    return new Response(null, { status: 202, headers });
  }

  return new Response(JSON.stringify(response), { status: 200, headers });
}
