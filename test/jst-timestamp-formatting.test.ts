import { describe, expect, it } from "vitest";
import { resolveArea } from "../src/area.js";
import {
  formatEarthquakesMarkdown,
  formatForecastMarkdown,
  formatOverviewMarkdown,
  formatWarningsMarkdown,
  parseEarthquakes,
  parseForecast,
  parseOverview,
  parseWarnings,
} from "../src/format.js";
import type { JmaForecastResponse } from "../src/jma.js";
import {
  AREA_MASTER_FIXTURE,
  FORECAST_130000_FIXTURE,
  OVERVIEW_130000_FIXTURE,
  QUAKE_LIST_FIXTURE,
  WARNING_130000_FIXTURE,
} from "./fixtures.js";

describe("JST normalization for timezone-aware JMA timestamps", () => {
  it("formats UTC and non-JST earthquake timestamps in JST consistent with chronological order", () => {
    const base = QUAKE_LIST_FIXTURE[0]!;
    const quakes = parseEarthquakes([
      { ...base, eid: "jst-midnight", at: "2026-01-02T00:00:00+09:00", anm: "千葉県東方沖", maxi: "3", mag: "4.1" },
      { ...base, eid: "utc-later", at: "2026-01-01T16:00:00Z", anm: "宮城県沖", maxi: "4", mag: "4.8" },
      { ...base, eid: "offset-minus5", at: "2026-01-01T10:30:00-05:00", anm: "福島県沖", maxi: "2", mag: "3.5" },
    ]);

    expect(quakes.map((q) => q.eventId)).toEqual(["utc-later", "offset-minus5", "jst-midnight"]);
    const md = formatEarthquakesMarkdown(quakes);
    const lines = md.split("\n");
    // 2026-01-01T16:00:00Z == 2026-01-02 01:00 JST
    expect(lines[1]).toContain("- 1/2 01:00 | 宮城県沖");
    // 2026-01-01T10:30:00-05:00 == 2026-01-01T15:30:00Z == 2026-01-02 00:30 JST
    expect(lines[2]).toContain("- 1/2 00:30 | 福島県沖");
    // 2026-01-02T00:00:00+09:00 == 2026-01-02 00:00 JST
    expect(lines[3]).toContain("- 1/2 00:00 | 千葉県東方沖");
  });

  it("converts UTC forecast reportDatetime and timeDefines to JST date keys, POP hours, and temp bounds", () => {
    const resolved = resolveArea(AREA_MASTER_FIXTURE, "東京");
    const utcForecast: JmaForecastResponse = [
      {
        publishingOffice: "気象庁",
        // 2026-12-03 11:00 JST
        reportDatetime: "2026-12-03T02:00:00Z",
        timeSeries: [
          {
            // 2026-12-03 11:00 JST and 2026-12-04 00:00 JST
            timeDefines: ["2026-12-03T02:00:00Z", "2026-12-03T15:00:00Z"],
            areas: [
              {
                area: { name: "東京地方", code: "130010" },
                weatherCodes: ["100", "200"],
                weathers: ["晴れ", "くもり"],
              },
            ],
          },
          {
            // 2026-12-03 12:00 JST, 18:00 JST, 2026-12-04 00:00 JST
            timeDefines: ["2026-12-03T03:00:00Z", "2026-12-03T09:00:00Z", "2026-12-03T15:00:00Z"],
            areas: [
              {
                area: { name: "東京地方", code: "130010" },
                pops: ["10", "20", "30"],
              },
            ],
          },
          {
            // JMA 11:00 JST quirk expressed in UTC:
            // Today: [09:00 JST (00:00Z), 00:00 JST (12/02 15:00Z)] -> max only (13)
            // Tomorrow: [00:00 JST (12/03 15:00Z), 09:00 JST (12/04 00:00Z)] -> min=5, max=12
            timeDefines: [
              "2026-12-03T00:00:00Z",
              "2026-12-02T15:00:00Z",
              "2026-12-03T15:00:00Z",
              "2026-12-04T00:00:00Z",
            ],
            areas: [
              {
                area: { name: "東京", code: "44132" },
                temps: ["13", "13", "5", "12"],
              },
            ],
          },
        ],
      },
      {
        ...FORECAST_130000_FIXTURE[1]!,
        reportDatetime: "2026-12-03T02:00:00Z",
      },
    ];

    const parsed = parseForecast(resolved, utcForecast);
    expect(parsed.shortTerm[0]?.date).toBe("2026-12-03");
    expect(parsed.shortTerm[0]?.tempMin).toBeUndefined();
    expect(parsed.shortTerm[0]?.tempMax).toBe("13");
    expect(parsed.shortTerm[0]?.pops).toEqual([
      { time: "12時", value: "10" },
      { time: "18時", value: "20" },
    ]);
    expect(parsed.shortTerm[1]?.date).toBe("2026-12-04");
    expect(parsed.shortTerm[1]?.tempMin).toBe("5");
    expect(parsed.shortTerm[1]?.tempMax).toBe("12");
    expect(parsed.shortTerm[1]?.pops).toEqual([{ time: "0時", value: "30" }]);

    const md = formatForecastMarkdown(parsed, "short");
    expect(md).toContain("気象庁 12/3 11:00発表");
    expect(md).toContain("12/3(木): 晴れ | 最高13℃ | 降水 12時10%/18時20%");
    expect(md).toContain("12/4(金): くもり | 5〜12℃ | 降水 0時30%");
  });

  it("formats UTC overview and warning report datetimes in JST and preserves invalid/offsetless timestamps safely", () => {
    const resolved = resolveArea(AREA_MASTER_FIXTURE, "台東区");
    const overview = parseOverview(resolved, {
      ...OVERVIEW_130000_FIXTURE,
      reportDatetime: "2026-12-03T15:30:00Z", // 2026-12-04 00:30 JST
    });
    expect(formatOverviewMarkdown(overview)).toContain("12/4 00:30発表");

    const warnings = parseWarnings(
      resolved,
      { ...WARNING_130000_FIXTURE, reportDatetime: "2026-12-03T23:45:00+00:00" }, // 2026-12-04 08:45 JST
      AREA_MASTER_FIXTURE,
    );
    expect(formatWarningsMarkdown(warnings)).toContain("12/4 08:45発表");

    // Offsetless timestamps stay as local JST; invalid calendar dates do not silently roll over to March.
    const invalidDateQuakes = parseEarthquakes([
      {
        ...QUAKE_LIST_FIXTURE[0]!,
        eid: "local-no-tz",
        at: "2026-01-02T09:15:00",
        anm: "茨城県沖",
        maxi: "2",
        mag: "3.2",
      },
      {
        ...QUAKE_LIST_FIXTURE[0]!,
        eid: "bad-feb30",
        at: "2026-02-30T10:00:00Z",
        anm: "長野県北部",
        maxi: "1",
        mag: "2.5",
      },
    ]);
    const md = formatEarthquakesMarkdown(invalidDateQuakes);
    expect(md).toContain("1/2 09:15 | 茨城県沖");
    expect(md).not.toContain("3/2 ");
    // Invalid calendar date sorts after valid timestamps instead of rolling over to March 2.
    expect(invalidDateQuakes.map((q) => q.eventId)).toEqual(["local-no-tz", "bad-feb30"]);
  });

  it("rejects invalid calendar dates in forecast date fallback without fabricating a weekday", () => {
    const resolved = resolveArea(AREA_MASTER_FIXTURE, "東京");
    const badDateForecast: JmaForecastResponse = [
      {
        publishingOffice: "気象庁",
        reportDatetime: "2026-02-28T02:00:00Z",
        timeSeries: [
          {
            timeDefines: ["2026-02-30T10:00:00Z", "2026-03-01T00:00:00+09:00"],
            areas: [
              {
                area: { name: "東京地方", code: "130010" },
                weatherCodes: ["100", "200"],
                weathers: ["晴れ", "くもり"],
              },
            ],
          },
        ],
      },
      {
        ...FORECAST_130000_FIXTURE[1]!,
        timeSeries: [
          {
            timeDefines: ["2026-02-30", "2026-03-01"],
            areas: [
              {
                area: { name: "東京地方", code: "130010" },
                weatherCodes: ["100", "200"],
                pops: ["10", "20"],
                reliabilities: ["", "A"],
              },
            ],
          },
        ],
      },
    ];

    const parsed = parseForecast(resolved, badDateForecast);
    const md = formatForecastMarkdown(parsed, "all");
    expect(md).toContain("- 2026-02-30: 晴れ");
    expect(md).not.toContain("2/30(");
    expect(md).toContain("- 3/1(日): くもり");
  });

  it("sorts mixed offsetless JST and explicit UTC earthquake timestamps consistently", () => {
    const base = QUAKE_LIST_FIXTURE[0]!;
    const quakes = parseEarthquakes([
      { ...base, eid: "offsetless-0900-jst", at: "2026-01-02T09:00:00", anm: "千葉県沖", maxi: "2", mag: "3.1" },
      { ...base, eid: "utc-0100-is-1000-jst", at: "2026-01-02T01:00:00Z", anm: "宮城県沖", maxi: "3", mag: "4.0" },
    ]);

    expect(quakes.map((q) => q.eventId)).toEqual(["utc-0100-is-1000-jst", "offsetless-0900-jst"]);
    const lines = formatEarthquakesMarkdown(quakes).split("\n");
    expect(lines[1]).toContain("- 1/2 10:00 | 宮城県沖");
    expect(lines[2]).toContain("- 1/2 09:00 | 千葉県沖");
  });
});
