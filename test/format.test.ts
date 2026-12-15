import { describe, expect, it } from "vitest";
import { resolveArea } from "../src/area.js";
import { decodeWarningCode, decodeWeatherCode } from "../src/codes.js";
import {
  formatEarthquakesMarkdown,
  formatForecastMarkdown,
  formatWarningsMarkdown,
  parseEarthquakes,
  parseForecast,
  parseWarnings,
} from "../src/format.js";
import {
  AREA_MASTER_FIXTURE,
  FORECAST_130000_FIXTURE,
  FORECAST_340000_FIXTURE,
  FORECAST_460100_FIXTURE,
  QUAKE_LIST_FIXTURE,
  WARNING_130000_FIXTURE,
} from "./fixtures.js";

describe("codes decoding", () => {
  it("decodes JMA weather codes 100..427 cleanly", () => {
    expect(decodeWeatherCode("100")).toBe("晴");
    expect(decodeWeatherCode("212")).toBe("曇後一時雨");
    expect(decodeWeatherCode("306")).toBe("大雨");
    expect(decodeWeatherCode("427")).toBe("雪一時みぞれ");
  });

  it("decodes classic and 2026 JMA warning codes with severity levels", () => {
    expect(decodeWarningCode("33")).toMatchObject({ name: "大雨特別警報", severity: "特別警報" });
    expect(decodeWarningCode("43")).toMatchObject({ name: "大雨危険警報", severity: "危険警報" });
    expect(decodeWarningCode("02")).toMatchObject({ name: "暴風雪警報", severity: "警報" });
    expect(decodeWarningCode("14")).toMatchObject({ name: "雷注意報", severity: "注意報" });
  });
});

describe("parseForecast & formatForecastMarkdown", () => {
  it("focuses Tokyo forecast on 東京地方 (no distant islands) and avoids duplicate today min temp", () => {
    const resolved = resolveArea(AREA_MASTER_FIXTURE, "東京");
    const parsed = parseForecast(resolved, FORECAST_130000_FIXTURE);

    expect(parsed.tempStation).toBe("東京");
    expect(parsed.shortTerm[0].tempMin).toBeUndefined();
    expect(parsed.shortTerm[0].tempMax).toBe("13");
    expect(parsed.shortTerm[1].tempMin).toBe("5");
    expect(parsed.shortTerm[1].tempMax).toBe("12");
    expect(parsed.weekly[6].weather).toBe("雪一時みぞれ");

    const md = formatForecastMarkdown(parsed, "all");
    expect(md).toContain("東京都 東京地方");
    expect(md).not.toContain("小笠原諸島");
    expect(md).not.toContain("伊豆諸島");
    expect(md).toContain("最高13℃");
    expect(md).toContain("5〜12℃");
    expect(md).toContain("雪一時みぞれ");
    expect(md.length).toBeGreaterThanOrEqual(300);
    expect(md.length).toBeLessThanOrEqual(750);
  });

  it("selects matching weather station for Fukuyama and Hiroshima Nishi-ku", () => {
    const nishi = resolveArea(AREA_MASTER_FIXTURE, "広島市西区");
    const parsedNishi = parseForecast(nishi, FORECAST_340000_FIXTURE);
    expect(parsedNishi.tempStation).toBe("広島");

    const fukuyama = resolveArea(AREA_MASTER_FIXTURE, "福山市");
    const parsedFukuyama = parseForecast(fukuyama, FORECAST_340000_FIXTURE);
    expect(parsedFukuyama.tempStation).toBe("福山");
    expect(parsedFukuyama.shortTerm[0].tempMax).toBe("18");
  });

  it("extracts Amami (460040) sub-region from 460100 forecast payload", () => {
    const amami = resolveArea(AREA_MASTER_FIXTURE, "奄美");
    const parsed = parseForecast(amami, FORECAST_460100_FIXTURE);
    expect(parsed.shortTerm[0].weather).toContain("雨");
    expect(parsed.tempStation).toBe("名瀬");
  });
});

describe("parseWarnings & formatWarningsMarkdown", () => {
  it("reports only active warnings and excludes 解除", () => {
    const taito = resolveArea(AREA_MASTER_FIXTURE, "台東区");
    const parsed = parseWarnings(taito, WARNING_130000_FIXTURE, AREA_MASTER_FIXTURE);
    expect(parsed.scope).toBe("class20");
    expect(parsed.active.map((w) => w.code)).toEqual(["33", "43", "03", "14"]);
    expect(parsed.active.some((w) => w.code === "21")).toBe(false);

    const md = formatWarningsMarkdown(parsed);
    expect(md).toContain("**特別警報**: 大雨特別警報(発表)");
    expect(md).toContain("**危険警報**: 大雨危険警報(継続)");
    expect(md).toContain("**警報**: 大雨警報(継続)");
    expect(md).toContain("**注意報**: 雷注意報(発表)");
    expect(md).not.toContain("乾燥注意報");
    expect(md).not.toContain("濃霧注意報");
  });

  it("reports 発表なし cleanly when only 解除 or no warnings exist", () => {
    const shibuya = resolveArea(AREA_MASTER_FIXTURE, "渋谷区");
    const parsed = parseWarnings(shibuya, WARNING_130000_FIXTURE, AREA_MASTER_FIXTURE);
    expect(parsed.active).toHaveLength(0);
    const md = formatWarningsMarkdown(parsed);
    expect(md).toContain("発表なし");
    expect(md).toContain("伊豆諸島北部(雷注意報)");
    expect(md).not.toContain("濃霧注意報");
  });
});

describe("parseEarthquakes & formatEarthquakesMarkdown", () => {
  it("deduplicates by eid, merges partial reports, and skips commentary bulletins", () => {
    const quakes = parseEarthquakes(QUAKE_LIST_FIXTURE, { limit: 10 });
    // 6 distinct earthquake events (commentary item skipped, 3x 20261203130150 merged, 2x 20261202100100 merged)
    expect(quakes).toHaveLength(6);
    expect(quakes.some((q) => q.title.includes("南海トラフ"))).toBe(false);

    const mergedIwate = quakes.find((q) => q.eventId === "20261202100100");
    expect(mergedIwate).toMatchObject({
      epicenter: "岩手県沖",
      magnitude: "5.8",
      maxIntensity: "5-",
      maxIntensityLabel: "5弱",
    });

    const md = formatEarthquakesMarkdown(quakes.slice(0, 5));
    expect(md).toContain("最大震度5弱");
    expect(md).toContain("最大震度5強");
    expect(md.length).toBeLessThanOrEqual(500);
  });

  it("filters by minScale accurately including 5- and 5+", () => {
    const scale3 = parseEarthquakes(QUAKE_LIST_FIXTURE, { limit: 10, minScale: 3 });
    expect(scale3.map((q) => q.eventId)).toEqual([
      "20261203130150", // 4
      "20261202100100", // 5-
      "20261201055948", // 5+
      "20261129080100", // 3
    ]);

    const scale5 = parseEarthquakes(QUAKE_LIST_FIXTURE, { limit: 10, minScale: 5 });
    expect(scale5.map((q) => q.eventId)).toEqual([
      "20261202100100", // 5-
      "20261201055948", // 5+
    ]);
  });
});

it("orders quake reports by instant across JST and UTC before limiting", () => {
  const base = QUAKE_LIST_FIXTURE[0]!;
  const items = [
    { ...base, eid: "early", at: "2026-01-02T00:00:00+09:00" },
    { ...base, eid: "late", at: "2026-01-01T16:00:00Z" },
  ];
  expect(parseEarthquakes(items, { limit: 1 })[0]?.eventId).toBe("late");
});

it("keeps the input order for simultaneous quakes and puts unknown times last", () => {
  const base = QUAKE_LIST_FIXTURE[0]!;
  const items = [
    { ...base, eid: "unknown", at: "", rdt: "" },
    { ...base, eid: "utc", at: "2026-01-01T15:00:00Z" },
    { ...base, eid: "jst", at: "2026-01-02T00:00:00+09:00" },
  ];
  expect(parseEarthquakes(items).map((quake) => quake.eventId)).toEqual(["utc", "jst", "unknown"]);
});
