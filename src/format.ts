import { AreaSearchHit, ResolvedArea } from "./area.js";
import {
  decodeWarningCode,
  decodeWeatherCode,
  formatMinScaleLabel,
  formatSeismicScale,
  isActiveWarningStatus,
  meetsMinScale,
  WarningSeverity,
} from "./codes.js";
import {
  JmaAreaMaster,
  JmaForecastResponse,
  JmaOverviewResponse,
  JmaQuakeListItem,
  JmaTimeSeriesArea,
  JmaWarningArea,
  JmaWarningResponse,
} from "./jma.js";

export type ForecastDaysMode = "short" | "weekly" | "all";

export interface ShortTermDay {
  date: string;
  weatherCode: string;
  weatherShort: string;
  weather: string;
  wind?: string;
  wave?: string;
  pops: Array<{ time: string; value: string }>;
  tempMin?: string;
  tempMax?: string;
}

export interface WeeklyDay {
  date: string;
  weatherCode: string;
  weather: string;
  pop?: string;
  reliability?: string;
  tempMin?: string;
  tempMax?: string;
}

export interface ParsedForecast {
  area: ResolvedArea;
  publishingOffice: string;
  reportDatetime: string;
  tempStation?: string;
  weeklyTempStation?: string;
  shortTerm: ShortTermDay[];
  weekly: WeeklyDay[];
}

export interface ParsedOverview {
  area: ResolvedArea;
  publishingOffice: string;
  reportDatetime: string;
  targetArea: string;
  headlineText: string;
  text: string;
}

export interface ActiveWarning {
  code: string;
  name: string;
  severity: WarningSeverity;
  rank: number;
  status: string;
}

export interface OtherRegionWarningSummary {
  code: string;
  name: string;
  warnings: ActiveWarning[];
}

export interface ParsedWarnings {
  area: ResolvedArea;
  publishingOffice: string;
  reportDatetime: string;
  headlineText: string;
  scope: "class20" | "class10";
  active: ActiveWarning[];
  otherRegions: OtherRegionWarningSummary[];
}

export interface ParsedEarthquake {
  eventId: string;
  time: string;
  epicenter: string;
  enEpicenter?: string;
  magnitude?: string;
  maxIntensity: string;
  maxIntensityLabel: string;
  title: string;
}

const WEEKDAYS_JA = ["日", "月", "火", "水", "木", "金", "土"];

function compactJmaText(text: string | undefined): string {
  if (!text) return "";
  return text.replace(/[\u3000\s]+/g, " ").trim();
}

interface JstDateTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  epochMs: number;
}

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const ISO_DATETIME_RE =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?(Z|[+-]\d{2}:?\d{2})?$/i;

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const probe = new Date(Date.UTC(year, month - 1, day));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() + 1 === month &&
    probe.getUTCDate() === day
  );
}

function parseIsoToJstParts(iso: string): JstDateTimeParts | null {
  const m = iso.match(ISO_DATETIME_RE);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hour = Number(m[4]);
  const minute = Number(m[5]);
  const second = m[6] ? Number(m[6]) : 0;
  const ms = m[7] ? Number(m[7].slice(0, 3).padEnd(3, "0")) : 0;
  const tz = m[8];

  if (hour > 23 || minute > 59 || second > 59) return null;
  if (!isValidCalendarDate(year, month, day)) return null;

  // Offsetless JMA timestamps and +09:00/+0900 are already in JST.
  if (!tz || tz === "+09:00" || tz === "+0900") {
    const epochMs = Date.UTC(year, month - 1, day, hour, minute, second, ms) - JST_OFFSET_MS;
    return { year, month, day, hour, minute, epochMs };
  }

  let offsetMinutes = 0;
  if (tz.toUpperCase() !== "Z") {
    const sign = tz[0] === "-" ? -1 : 1;
    const digits = tz.slice(1).replace(":", "");
    const oh = Number(digits.slice(0, 2));
    const om = Number(digits.slice(2, 4));
    if (oh > 23 || om > 59) return null;
    offsetMinutes = sign * (oh * 60 + om);
  }

  const utcMs =
    Date.UTC(year, month - 1, day, hour, minute, second, ms) - offsetMinutes * 60 * 1000;
  const jst = new Date(utcMs + JST_OFFSET_MS);
  return {
    year: jst.getUTCFullYear(),
    month: jst.getUTCMonth() + 1,
    day: jst.getUTCDate(),
    hour: jst.getUTCHours(),
    minute: jst.getUTCMinutes(),
    epochMs: utcMs,
  };
}

function parseJmaTimestampMs(iso: string): number {
  const jst = parseIsoToJstParts(iso);
  if (jst) return jst.epochMs;
  if (ISO_DATETIME_RE.test(iso)) return Number.NaN;
  return Date.parse(iso);
}

function formatDateMd(iso: string): string {
  const jst = parseIsoToJstParts(iso);
  if (jst) {
    const dt = new Date(Date.UTC(jst.year, jst.month - 1, jst.day));
    const wd = WEEKDAYS_JA[dt.getUTCDay()];
    return `${jst.month}/${jst.day}(${wd})`;
  }
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (!isValidCalendarDate(year, month, day)) return iso;
  const dt = new Date(Date.UTC(year, month - 1, day));
  const wd = WEEKDAYS_JA[dt.getUTCDay()];
  return `${month}/${day}(${wd})`;
}

function formatReportDatetime(iso: string): string {
  const jst = parseIsoToJstParts(iso);
  if (!jst) return iso;
  const hh = String(jst.hour).padStart(2, "0");
  const mm = String(jst.minute).padStart(2, "0");
  return `${jst.month}/${jst.day} ${hh}:${mm}`;
}

function extractDateKey(iso: string): string {
  const jst = parseIsoToJstParts(iso);
  if (jst) {
    return `${String(jst.year).padStart(4, "0")}-${String(jst.month).padStart(2, "0")}-${String(jst.day).padStart(2, "0")}`;
  }
  return iso.slice(0, 10);
}

function extractHourLabel(iso: string): string {
  const jst = parseIsoToJstParts(iso);
  if (jst) return `${jst.hour}時`;
  const m = iso.match(/T(\d{2}):/);
  return m ? `${Number(m[1])}時` : iso;
}

function extractHour2(iso: string): string {
  const jst = parseIsoToJstParts(iso);
  if (jst) return String(jst.hour).padStart(2, "0");
  return iso.slice(11, 13);
}

function parseShortTermTemps(
  timeDefines: string[],
  temps: string[],
  reportDateKey: string,
): Map<string, { min?: string; max?: string }> {
  const byDate = new Map<string, Array<{ hour: string; value: string }>>();
  for (let i = 0; i < timeDefines.length && i < temps.length; i++) {
    const val = temps[i]?.trim();
    if (!val) continue;
    const dateKey = extractDateKey(timeDefines[i]);
    const hour = extractHour2(timeDefines[i]);
    const list = byDate.get(dateKey) ?? [];
    list.push({ hour, value: val });
    byDate.set(dateKey, list);
  }

  const result = new Map<string, { min?: string; max?: string }>();
  for (const [dateKey, entries] of byDate.entries()) {
    if (entries.length >= 2) {
      // JMA 05:00/11:00 quirk: for reportDate, [T09:00, T00:00] are BOTH today's daytime max.
      // For tomorrow, [T00:00, T09:00] are [min, max].
      if (entries[0].hour === "09" && entries[1].hour === "00") {
        result.set(dateKey, { max: entries[0].value });
      } else {
        const minEntry = entries.find((e) => e.hour === "00") ?? entries[0];
        const maxEntry = entries.find((e) => e.hour === "09") ?? entries[entries.length - 1];
        result.set(dateKey, { min: minEntry.value, max: maxEntry.value });
      }
    } else if (entries.length === 1) {
      const only = entries[0];
      if (only.hour === "09" || dateKey === reportDateKey) {
        result.set(dateKey, { max: only.value });
      } else {
        result.set(dateKey, { min: only.value });
      }
    }
  }
  return result;
}

function pickTempStation(
  shortTempAreas: JmaTimeSeriesArea[] | undefined,
  shortClass10Areas: JmaTimeSeriesArea[],
  class10Index: number,
  weeklyStationCode: string | undefined,
  resolved: ResolvedArea,
): JmaTimeSeriesArea | undefined {
  if (!shortTempAreas || shortTempAreas.length === 0) return undefined;

  // If the user explicitly queried a city matching a station name (e.g. 福山, 呉, 名護), prefer it.
  const qStem = (resolved.class20Name ?? resolved.query).replace(/[市区町村]$/, "");
  if (qStem.length >= 2) {
    const exactStation = shortTempAreas.find((a) => a.area.name === qStem);
    if (exactStation) return exactStation;
  }

  // If 1:1 with short class10 areas (e.g., Tokyo 4==4, Sapporo 3==3, Okinawa 3==3), align by index.
  if (
    class10Index >= 0 &&
    shortTempAreas.length === shortClass10Areas.length &&
    shortTempAreas[class10Index]
  ) {
    return shortTempAreas[class10Index];
  }

  // Otherwise align with the weekly representative station code (e.g., Hiroshima 67437, Naze 88837).
  if (weeklyStationCode) {
    const byWeekly = shortTempAreas.find((a) => a.area.code === weeklyStationCode);
    if (byWeekly) return byWeekly;
  }

  return shortTempAreas[0];
}

export function parseForecast(
  resolved: ResolvedArea,
  raw: JmaForecastResponse,
): ParsedForecast {
  const shortBlock = raw[0];
  const weeklyBlock = raw[1];

  const reportDatetime = shortBlock?.reportDatetime ?? weeklyBlock?.reportDatetime ?? "";
  const publishingOffice = shortBlock?.publishingOffice ?? weeklyBlock?.publishingOffice ?? "気象庁";
  const reportDateKey = extractDateKey(reportDatetime);

  // Weekly forecast & representative weekly station
  const weeklyWeatherTs = weeklyBlock?.timeSeries?.[0];
  const weeklyTempTs = weeklyBlock?.timeSeries?.[1];

  let weeklyAreaIdx = -1;
  if (weeklyWeatherTs?.areas) {
    weeklyAreaIdx = weeklyWeatherTs.areas.findIndex(
      (a) => a.area.code === resolved.class10Code,
    );
    if (weeklyAreaIdx === -1) {
      weeklyAreaIdx = weeklyWeatherTs.areas.findIndex(
        (a) => a.area.code === resolved.officeCode || a.area.code === resolved.forecastOfficeCode,
      );
    }
    if (weeklyAreaIdx === -1) weeklyAreaIdx = 0;
  }

  const weeklyWeatherArea =
    weeklyAreaIdx >= 0 ? weeklyWeatherTs?.areas[weeklyAreaIdx] : undefined;
  const weeklyTempArea =
    weeklyAreaIdx >= 0
      ? weeklyTempTs?.areas[weeklyAreaIdx] ?? weeklyTempTs?.areas[0]
      : weeklyTempTs?.areas[0];

  const weekly: WeeklyDay[] = [];
  if (weeklyWeatherTs && weeklyWeatherArea) {
    const tDefs = weeklyWeatherTs.timeDefines;
    const tempDateMap = new Map<string, { min?: string; max?: string }>();
    if (weeklyTempTs && weeklyTempArea) {
      for (let i = 0; i < weeklyTempTs.timeDefines.length; i++) {
        const dk = extractDateKey(weeklyTempTs.timeDefines[i]);
        const tMin = weeklyTempArea.tempsMin?.[i]?.trim() || undefined;
        const tMax = weeklyTempArea.tempsMax?.[i]?.trim() || undefined;
        tempDateMap.set(dk, { min: tMin, max: tMax });
      }
    }

    for (let i = 0; i < tDefs.length; i++) {
      const dateKey = extractDateKey(tDefs[i]);
      const code = weeklyWeatherArea.weatherCodes?.[i] ?? "";
      const pop = weeklyWeatherArea.pops?.[i]?.trim() || undefined;
      const rel = weeklyWeatherArea.reliabilities?.[i]?.trim() || undefined;
      const temps = tempDateMap.get(dateKey);
      weekly.push({
        date: dateKey,
        weatherCode: code,
        weather: decodeWeatherCode(code),
        ...(pop ? { pop } : {}),
        ...(rel ? { reliability: rel } : {}),
        ...(temps?.min ? { tempMin: temps.min } : {}),
        ...(temps?.max ? { tempMax: temps.max } : {}),
      });
    }
  }

  // Short-term (3-day) forecast
  const shortWeatherTs = shortBlock?.timeSeries?.[0];
  const shortPopTs = shortBlock?.timeSeries?.[1];
  const shortTempTs = shortBlock?.timeSeries?.[2];

  const shortClass10Areas = shortWeatherTs?.areas ?? [];
  let class10Idx = shortClass10Areas.findIndex(
    (a) => a.area.code === resolved.class10Code,
  );
  if (class10Idx === -1) class10Idx = 0;

  const shortWeatherArea = shortClass10Areas[class10Idx];
  const shortPopArea =
    shortPopTs?.areas.find((a) => a.area.code === shortWeatherArea?.area.code) ??
    shortPopTs?.areas[class10Idx] ??
    shortPopTs?.areas[0];

  const shortTempArea = pickTempStation(
    shortTempTs?.areas,
    shortClass10Areas,
    class10Idx,
    weeklyTempArea?.area.code,
    resolved,
  );

  const shortTempMap =
    shortTempTs && shortTempArea?.temps
      ? parseShortTermTemps(shortTempTs.timeDefines, shortTempArea.temps, reportDateKey)
      : new Map<string, { min?: string; max?: string }>();

  const popsByDate = new Map<string, Array<{ time: string; value: string }>>();
  if (shortPopTs && shortPopArea?.pops) {
    for (let i = 0; i < shortPopTs.timeDefines.length && i < shortPopArea.pops.length; i++) {
      const val = shortPopArea.pops[i]?.trim();
      if (val === undefined || val === "") continue;
      const dk = extractDateKey(shortPopTs.timeDefines[i]);
      const list = popsByDate.get(dk) ?? [];
      list.push({ time: extractHourLabel(shortPopTs.timeDefines[i]), value: val });
      popsByDate.set(dk, list);
    }
  }

  const shortTerm: ShortTermDay[] = [];
  if (shortWeatherTs && shortWeatherArea) {
    for (let i = 0; i < shortWeatherTs.timeDefines.length; i++) {
      const dateKey = extractDateKey(shortWeatherTs.timeDefines[i]);
      const code = shortWeatherArea.weatherCodes?.[i] ?? "";
      const weather = compactJmaText(shortWeatherArea.weathers?.[i]) || decodeWeatherCode(code);
      const wind = compactJmaText(shortWeatherArea.winds?.[i]) || undefined;
      const wave = compactJmaText(shortWeatherArea.waves?.[i]) || undefined;
      const temps = shortTempMap.get(dateKey);
      shortTerm.push({
        date: dateKey,
        weatherCode: code,
        weatherShort: decodeWeatherCode(code),
        weather,
        ...(wind ? { wind } : {}),
        ...(wave ? { wave } : {}),
        pops: popsByDate.get(dateKey) ?? [],
        ...(temps?.min ? { tempMin: temps.min } : {}),
        ...(temps?.max ? { tempMax: temps.max } : {}),
      });
    }
  }

  return {
    area: resolved,
    publishingOffice,
    reportDatetime,
    tempStation: shortTempArea?.area.name,
    weeklyTempStation: weeklyTempArea?.area.name,
    shortTerm,
    weekly,
  };
}

function formatTempPair(min?: string, max?: string): string {
  if (min && max) return `${min}〜${max}℃`;
  if (max) return `最高${max}℃`;
  if (min) return `最低${min}℃`;
  return "";
}

export function formatForecastMarkdown(
  data: ParsedForecast,
  days: ForecastDaysMode = "all",
): string {
  const lines: string[] = [];
  lines.push(
    `# ${data.area.displayName} の天気（${data.publishingOffice} ${formatReportDatetime(data.reportDatetime)}発表）`,
  );
  if (data.area.note) {
    lines.push(`※${data.area.note}`);
  }

  if (days === "short" || days === "all") {
    const stationNote = data.tempStation ? `（気温:${data.tempStation}）` : "";
    lines.push("", `## 3日間予報${stationNote}`);
    for (const day of data.shortTerm) {
      const parts: string[] = [`- ${formatDateMd(day.date)}: ${day.weather}`];
      const tempStr = formatTempPair(day.tempMin, day.tempMax);
      if (tempStr) parts.push(tempStr);
      if (day.pops.length > 0) {
        const popStr = day.pops.map((p) => `${p.time}${p.value}%`).join("/");
        parts.push(`降水 ${popStr}`);
      }
      if (day.wind) {
        parts.push(`風:${day.wind}`);
      }
      lines.push(parts.join(" | "));
    }
  }

  if ((days === "weekly" || days === "all") && data.weekly.length > 0) {
    const stationNote = data.weeklyTempStation ? `（${data.weeklyTempStation}）` : "";
    lines.push("", `## 週間予報${stationNote}`);
    // When showing "all", skip day 0 if its date already has complete short-term data & empty weekly temps/pop
    const shortDates = new Set(data.shortTerm.map((d) => d.date));
    for (let i = 0; i < data.weekly.length; i++) {
      const day = data.weekly[i];
      if (
        days === "all" &&
        i === 0 &&
        shortDates.has(day.date) &&
        !day.tempMin &&
        !day.tempMax &&
        !day.pop
      ) {
        continue;
      }
      const parts: string[] = [`- ${formatDateMd(day.date)}: ${day.weather}`];
      const tempStr = formatTempPair(day.tempMin, day.tempMax);
      if (tempStr) parts.push(tempStr);
      if (day.pop) {
        parts.push(`降水${day.pop}%${day.reliability ? `(${day.reliability})` : ""}`);
      }
      lines.push(parts.join(" | "));
    }
  }

  return lines.join("\n");
}

export function parseOverview(
  resolved: ResolvedArea,
  raw: JmaOverviewResponse,
): ParsedOverview {
  return {
    area: resolved,
    publishingOffice: raw.publishingOffice,
    reportDatetime: raw.reportDatetime,
    targetArea: raw.targetArea,
    headlineText: compactJmaText(raw.headlineText),
    text: raw.text
      .replace(/\r\n/g, "\n")
      .split("\n")
      .map((line) => line.replace(/^[\u3000\s]+/, "").trimEnd())
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim(),
  };
}

export function formatOverviewMarkdown(data: ParsedOverview): string {
  const lines: string[] = [
    `# ${data.targetArea} の天気概況（${data.publishingOffice} ${formatReportDatetime(data.reportDatetime)}発表）`,
  ];
  if (data.area.note) {
    lines.push(`※${data.area.note}`);
  }
  if (data.headlineText) {
    lines.push("", `**${data.headlineText}**`);
  }
  lines.push("", data.text);
  return lines.join("\n");
}

function extractActiveWarnings(areaEntry: JmaWarningArea | undefined): ActiveWarning[] {
  if (!areaEntry?.warnings) return [];
  const seen = new Map<string, ActiveWarning>();
  for (const w of areaEntry.warnings) {
    if (!w.code || !isActiveWarningStatus(w.status)) continue;
    const info = decodeWarningCode(w.code);
    if (!seen.has(info.code)) {
      seen.set(info.code, {
        code: info.code,
        name: info.name,
        severity: info.severity,
        rank: info.rank,
        status: w.status!.trim(),
      });
    }
  }
  return [...seen.values()].sort(
    (a, b) => b.rank - a.rank || a.code.localeCompare(b.code),
  );
}

export function parseWarnings(
  resolved: ResolvedArea,
  raw: JmaWarningResponse,
  master: JmaAreaMaster,
): ParsedWarnings {
  const class10Areas = raw.areaTypes?.[0]?.areas ?? [];
  const class20Areas = raw.areaTypes?.[1]?.areas ?? [];

  let scope: "class20" | "class10" = "class10";
  let active: ActiveWarning[] = [];

  if (resolved.class20Code) {
    const c20Entry = class20Areas.find((a) => a.code === resolved.class20Code);
    if (c20Entry) {
      scope = "class20";
      active = extractActiveWarnings(c20Entry);
    }
  } else if (resolved.matchedClass20Codes && resolved.matchedClass20Codes.length > 0) {
    const matchedEntries = class20Areas.filter((a) =>
      resolved.matchedClass20Codes!.includes(a.code),
    );
    if (matchedEntries.length > 0) {
      scope = "class20";
      const merged = new Map<string, ActiveWarning>();
      for (const entry of matchedEntries) {
        for (const aw of extractActiveWarnings(entry)) {
          if (!merged.has(aw.code)) merged.set(aw.code, aw);
        }
      }
      active = [...merged.values()].sort(
        (a, b) => b.rank - a.rank || a.code.localeCompare(b.code),
      );
    }
  }

  if (scope === "class10") {
    const c10Entry =
      class10Areas.find((a) => a.code === resolved.class10Code) ?? class10Areas[0];
    active = extractActiveWarnings(c10Entry);
  }

  // Summarize other class10 sub-regions in the same office that have active warnings
  const otherRegions: OtherRegionWarningSummary[] = [];
  for (const entry of class10Areas) {
    if (entry.code === resolved.class10Code) continue;
    const regionActive = extractActiveWarnings(entry);
    if (regionActive.length > 0) {
      const regionName = master.class10s[entry.code]?.name ?? entry.code;
      otherRegions.push({
        code: entry.code,
        name: regionName,
        warnings: regionActive,
      });
    }
  }

  return {
    area: resolved,
    publishingOffice: raw.publishingOffice,
    reportDatetime: raw.reportDatetime,
    headlineText: compactJmaText(raw.headlineText),
    scope,
    active,
    otherRegions,
  };
}

export function formatWarningsMarkdown(data: ParsedWarnings): string {
  const lines: string[] = [
    `# ${data.area.displayName} の警報・注意報（${data.publishingOffice} ${formatReportDatetime(data.reportDatetime)}発表）`,
  ];

  if (data.active.length === 0) {
    lines.push("発表なし（特別警報・警報・注意報なし）");
  } else {
    const order: WarningSeverity[] = ["特別警報", "危険警報", "警報", "注意報"];
    for (const sev of order) {
      const group = data.active.filter((w) => w.severity === sev);
      if (group.length === 0) continue;
      const items = group.map((w) => `${w.name}(${w.status})`).join("・");
      lines.push(`- **${sev}**: ${items}`);
    }
  }

  if (data.otherRegions.length > 0) {
    const summary = data.otherRegions
      .map((r) => `${r.name}(${r.warnings.map((w) => w.name).join("・")})`)
      .join(", ");
    lines.push(`※同予報区他地域: ${summary}`);
  }

  return lines.join("\n");
}

function scoreQuakeCompleteness(item: JmaQuakeListItem): number {
  let score = 0;
  if (item.ttl === "震源・震度情報") score += 4;
  if (item.anm) score += 2;
  if (item.maxi) score += 2;
  if (item.mag) score += 1;
  return score;
}

export function parseEarthquakes(
  rawList: JmaQuakeListItem[],
  options: { limit?: number; minScale?: number } = {},
): ParsedEarthquake[] {
  const limit = Math.max(1, Math.min(30, options.limit ?? 10));
  const minScale = options.minScale ?? 0;

  // Group by event id (eid), preserving latest/most-complete fields across reports
  const grouped = new Map<string, JmaQuakeListItem>();
  for (const item of rawList) {
    if (!item.eid) continue;
    // Skip non-event commentary bulletins (e.g., 南海トラフ地震関連解説情報) with no epicenter/mag/intensity
    if (!item.anm && !item.maxi && !item.mag) continue;

    const existing = grouped.get(item.eid);
    if (!existing) {
      grouped.set(item.eid, { ...item });
      continue;
    }

    const existingScore = scoreQuakeCompleteness(existing);
    const incomingScore = scoreQuakeCompleteness(item);
    const existingCtt = existing.ctt ?? "";
    const incomingCtt = item.ctt ?? "";

    const primary =
      incomingScore > existingScore ||
      (incomingScore === existingScore && incomingCtt > existingCtt)
        ? item
        : existing;
    const secondary = primary === item ? existing : item;

    grouped.set(item.eid, {
      ...primary,
      at: primary.at || secondary.at,
      anm: primary.anm || secondary.anm,
      en_anm: primary.en_anm || secondary.en_anm,
      mag: primary.mag || secondary.mag,
      maxi: primary.maxi || secondary.maxi,
      ttl: primary.ttl || secondary.ttl,
    });
  }

  const deduped: ParsedEarthquake[] = [];
  for (const item of grouped.values()) {
    if (!meetsMinScale(item.maxi, minScale)) continue;
    const maxi = item.maxi?.trim() ?? "";
    deduped.push({
      eventId: item.eid,
      time: item.at || item.rdt || "",
      epicenter: item.anm?.trim() || "震源調査中",
      ...(item.en_anm?.trim() ? { enEpicenter: item.en_anm.trim() } : {}),
      ...(item.mag?.trim() ? { magnitude: item.mag.trim() } : {}),
      maxIntensity: maxi,
      maxIntensityLabel: formatSeismicScale(maxi),
      title: item.ttl?.trim() || "地震情報",
    });
  }

  return deduped
    .sort((a, b) => {
      const left = parseJmaTimestampMs(a.time);
      const right = parseJmaTimestampMs(b.time);
      if (Number.isNaN(left)) return Number.isNaN(right) ? 0 : 1;
      return Number.isNaN(right) ? -1 : right - left;
    })
    .slice(0, limit);
}

export function formatEarthquakesMarkdown(
  quakes: ParsedEarthquake[],
  minScale?: number,
): string {
  const filterNote =
    minScale && minScale > 0 ? `・震度${formatMinScaleLabel(minScale)}以上` : "";
  const lines: string[] = [
    `# 最新の地震情報（気象庁${filterNote}・${quakes.length}件）`,
  ];
  if (quakes.length === 0) {
    lines.push("該当する地震情報はありません。");
    return lines.join("\n");
  }
  for (const q of quakes) {
    const timeStr = q.time ? formatReportDatetime(q.time) : "-";
    const intensity = q.maxIntensity ? `最大震度${q.maxIntensityLabel}` : "震度観測なし";
    const mag = q.magnitude ? `M${q.magnitude}` : "M不明";
    lines.push(`- ${timeStr} | ${q.epicenter} | ${intensity} | ${mag}`);
  }
  return lines.join("\n");
}

export function formatAreasMarkdown(hits: AreaSearchHit[], query?: string): string {
  const heading = query
    ? `# 地域検索「${query}」（${hits.length}件）`
    : `# 気象庁予報区一覧（${hits.length}件）`;
  const lines: string[] = [heading];
  if (hits.length === 0) {
    lines.push("一致する地域はありません。都道府県名・市区町村名・ローマ字で再検索してください。");
    return lines.join("\n");
  }
  for (const h of hits) {
    if (h.level === "office") {
      lines.push(`- ${h.code} | ${h.name}${h.enName ? ` (${h.enName})` : ""}`);
    } else if (h.level === "class10") {
      lines.push(`- ${h.code} | ${h.name} (${h.officeName} ${h.officeCode})`);
    } else {
      const region =
        h.class10Name && h.class10Name !== h.officeName
          ? `${h.officeName}${h.class10Name}`
          : h.officeName;
      lines.push(`- ${h.code} | ${h.name} (${region} ${h.officeCode})`);
    }
  }
  return lines.join("\n");
}
