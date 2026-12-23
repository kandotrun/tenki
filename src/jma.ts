export const JMA_BASE = "https://www.jma.go.jp/bosai";

export const JMA_URLS = {
  area: `${JMA_BASE}/common/const/area.json`,
  forecast: (officeCode: string) =>
    `${JMA_BASE}/forecast/data/forecast/${officeCode}.json`,
  overview: (officeCode: string) =>
    `${JMA_BASE}/forecast/data/overview_forecast/${officeCode}.json`,
  warning: (officeCode: string) =>
    `${JMA_BASE}/warning/data/warning/${officeCode}.json`,
  quakeList: `${JMA_BASE}/quake/data/list.json`,
} as const;

export const JMA_TTL = {
  area: 86_400, // 24 hours
  forecast: 600, // 10 minutes
  overview: 600, // 10 minutes
  warning: 180, // 3 minutes
  quakeList: 60, // 1 minute
} as const;

// In JMA's data layout, Tokachi (014030) and Amami (460040) have standalone warning JSONs,
// while their short-term/weekly forecasts & overviews are published inside 014100 and 460100.
export const FORECAST_OFFICE_FALLBACK: Record<string, string> = {
  "014030": "014100",
  "460040": "460100",
};

export function toForecastOfficeCode(officeCode: string): string {
  return FORECAST_OFFICE_FALLBACK[officeCode] ?? officeCode;
}

export interface JmaAreaNode {
  name: string;
  enName?: string;
  kana?: string;
  officeName?: string;
  parent?: string;
  children?: string[];
}

export interface JmaAreaMaster {
  centers: Record<string, JmaAreaNode>;
  offices: Record<string, JmaAreaNode>;
  class10s: Record<string, JmaAreaNode>;
  class15s: Record<string, JmaAreaNode>;
  class20s: Record<string, JmaAreaNode>;
}

export interface JmaTimeSeriesArea {
  area: { name: string; code: string };
  weatherCodes?: string[];
  weathers?: string[];
  winds?: string[];
  waves?: string[];
  pops?: string[];
  reliabilities?: string[];
  temps?: string[];
  tempsMin?: string[];
  tempsMinUpper?: string[];
  tempsMinLower?: string[];
  tempsMax?: string[];
  tempsMaxUpper?: string[];
  tempsMaxLower?: string[];
}

export interface JmaTimeSeries {
  timeDefines: string[];
  areas: JmaTimeSeriesArea[];
}

export interface JmaForecastBlock {
  publishingOffice: string;
  reportDatetime: string;
  timeSeries: JmaTimeSeries[];
  tempAverage?: {
    areas: Array<{ area: { name: string; code: string }; min: string; max: string }>;
  };
  precipAverage?: {
    areas: Array<{ area: { name: string; code: string }; min: string; max: string }>;
  };
}

export type JmaForecastResponse = JmaForecastBlock[];

export interface JmaOverviewResponse {
  publishingOffice: string;
  reportDatetime: string;
  targetArea: string;
  headlineText: string;
  text: string;
}

export interface JmaWarningItem {
  code?: string;
  status?: string;
  condition?: string;
}

export interface JmaWarningArea {
  code: string;
  warnings?: JmaWarningItem[];
}

export interface JmaWarningResponse {
  reportDatetime: string;
  publishingOffice: string;
  headlineText?: string;
  areaTypes: Array<{
    areas: JmaWarningArea[];
  }>;
}

export interface JmaQuakeListItem {
  ctt?: string;
  eid: string;
  rdt?: string;
  ttl?: string;
  ift?: string;
  ser?: string;
  at?: string;
  anm?: string;
  en_anm?: string;
  acd?: string;
  cod?: string;
  mag?: string;
  maxi?: string;
  json?: string;
}

export class JmaUpstreamError extends Error {
  readonly status: number;
  readonly url: string;

  constructor(status: number, url: string, message?: string) {
    super(message ?? `JMA upstream error (${status}) for ${url}`);
    this.name = "JmaUpstreamError";
    this.status = status;
    this.url = url;
  }
}

export type FetchLike = typeof fetch;

let areaMemoryCache: { data: JmaAreaMaster; expiresAt: number } | null = null;

export function clearAreaMemoryCache(): void {
  areaMemoryCache = null;
}

function getEdgeCache(): Cache | null {
  try {
    const cacheStorage = (globalThis as unknown as { caches?: { default?: Cache } }).caches;
    return cacheStorage?.default ?? null;
  } catch {
    return null;
  }
}

export async function fetchJmaJson<T>(
  url: string,
  ttlSeconds: number,
  fetcher: FetchLike = fetch,
): Promise<T> {
  const edgeCache = getEdgeCache();
  const cacheKey = new Request(url, { method: "GET" });

  if (edgeCache) {
    try {
      const cached = await edgeCache.match(cacheKey);
      if (cached) {
        return (await cached.json()) as T;
      }
    } catch {
      // Ignore edge cache read failures and proceed to upstream.
    }
  }

  // Transport-level failures (DNS, connection reset, dropped body) reject instead of
  // returning a Response; surface them as a 502 upstream error rather than a raw 500.
  let res: Response;
  try {
    res = await fetcher(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "tenki.2-38.com (Cloudflare Workers JMA API wrapper)",
      },
    });
  } catch {
    throw new JmaUpstreamError(502, url, `Could not reach JMA for ${url}`);
  }

  if (!res.ok) {
    throw new JmaUpstreamError(res.status, url);
  }

  let text: string;
  try {
    text = await res.text();
  } catch {
    throw new JmaUpstreamError(502, url, `Failed to read JMA response body for ${url}`);
  }
  let data: T;
  try {
    data = JSON.parse(text) as T;
  } catch {
    throw new JmaUpstreamError(502, url, `JMA returned non-JSON response for ${url}`);
  }

  if (edgeCache) {
    try {
      const toCache = new Response(text, {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": `public, s-maxage=${ttlSeconds}`,
        },
      });
      await edgeCache.put(cacheKey, toCache);
    } catch {
      // Ignore edge cache write failures.
    }
  }

  return data;
}

export async function fetchAreaMaster(
  fetcher: FetchLike = fetch,
  bypassMemoryCache = false,
): Promise<JmaAreaMaster> {
  const now = Date.now();
  if (!bypassMemoryCache && areaMemoryCache && areaMemoryCache.expiresAt > now) {
    return areaMemoryCache.data;
  }
  const data = await fetchJmaJson<JmaAreaMaster>(JMA_URLS.area, JMA_TTL.area, fetcher);
  if (!bypassMemoryCache) {
    areaMemoryCache = {
      data,
      expiresAt: now + JMA_TTL.area * 1000,
    };
  }
  return data;
}

export async function fetchForecast(
  officeCode: string,
  fetcher: FetchLike = fetch,
): Promise<JmaForecastResponse> {
  const targetCode = toForecastOfficeCode(officeCode);
  return fetchJmaJson<JmaForecastResponse>(
    JMA_URLS.forecast(targetCode),
    JMA_TTL.forecast,
    fetcher,
  );
}

export async function fetchOverview(
  officeCode: string,
  fetcher: FetchLike = fetch,
): Promise<JmaOverviewResponse> {
  const targetCode = toForecastOfficeCode(officeCode);
  return fetchJmaJson<JmaOverviewResponse>(
    JMA_URLS.overview(targetCode),
    JMA_TTL.overview,
    fetcher,
  );
}

export async function fetchWarnings(
  officeCode: string,
  fetcher: FetchLike = fetch,
): Promise<JmaWarningResponse> {
  return fetchJmaJson<JmaWarningResponse>(
    JMA_URLS.warning(officeCode),
    JMA_TTL.warning,
    fetcher,
  );
}

export async function fetchQuakeList(
  fetcher: FetchLike = fetch,
): Promise<JmaQuakeListItem[]> {
  return fetchJmaJson<JmaQuakeListItem[]>(
    JMA_URLS.quakeList,
    JMA_TTL.quakeList,
    fetcher,
  );
}
