import { describe, expect, it } from "vitest";
import { AreaNotFoundError, resolveArea, searchAreas } from "../src/area.js";
import type { JmaAreaMaster } from "../src/jma.js";
import { AREA_MASTER_FIXTURE } from "./fixtures.js";

const DUPLICATE_CITY_MASTER: JmaAreaMaster = {
  ...AREA_MASTER_FIXTURE,
  class20s: {
    ...AREA_MASTER_FIXTURE.class20s,
    "1320600": { name: "府中市", enName: "Fuchu City", kana: "ふちゅうし", parent: "130011" },
    "3420800": { name: "府中市", enName: "Fuchu City", kana: "ふちゅうし", parent: "340012" },
  },
};

describe("prefecture-qualified and spaced Japanese area queries", () => {
  it("resolves Japanese municipality names containing ASCII or full-width spaces", () => {
    const asciiSpace = resolveArea(AREA_MASTER_FIXTURE, "広島市 西区");
    expect(asciiSpace.officeCode).toBe("340000");
    expect(asciiSpace.class20Code).toBe("3410400");
    expect(asciiSpace.class20Name).toBe("広島市西区");

    const fullWidthSpace = resolveArea(AREA_MASTER_FIXTURE, "広島市　西区");
    expect(fullWidthSpace.officeCode).toBe("340000");
    expect(fullWidthSpace.class20Code).toBe("3410400");

    const searchHits = searchAreas(AREA_MASTER_FIXTURE, "広島市　西区", 5);
    expect(searchHits[0]?.code).toBe("3410400");

    // Spaced municipality sharing its prefix with a short prefecture name must stay intact
    const spacedCity = resolveArea(AREA_MASTER_FIXTURE, "広島 市");
    expect(spacedCity.officeCode).toBe("340000");
    expect(spacedCity.matchedClass20Codes).toEqual(["3410100", "3410400"]);
    const spacedCitySearch = searchAreas(AREA_MASTER_FIXTURE, "広島 市", 10);
    expect(spacedCitySearch.map((h) => h.code)).toEqual(["3410100", "3410400"]);
  });

  it("resolves prefecture-qualified municipalities and sub-regions across single- and multi-office prefectures", () => {
    expect(resolveArea(AREA_MASTER_FIXTURE, "東京都台東区")).toMatchObject({
      officeCode: "130000",
      class10Code: "130010",
      class20Code: "1310600",
    });

    expect(resolveArea(AREA_MASTER_FIXTURE, "東京都 渋谷区")).toMatchObject({
      officeCode: "130000",
      class20Code: "1311300",
    });

    expect(resolveArea(AREA_MASTER_FIXTURE, "東京都小笠原諸島")).toMatchObject({
      officeCode: "130000",
      class10Code: "130040",
    });

    expect(resolveArea(AREA_MASTER_FIXTURE, "広島県福山市")).toMatchObject({
      officeCode: "340000",
      class20Code: "3420700",
    });

    expect(resolveArea(AREA_MASTER_FIXTURE, "広島県 広島市西区")).toMatchObject({
      officeCode: "340000",
      class20Code: "3410400",
    });

    expect(resolveArea(AREA_MASTER_FIXTURE, "広島県広島市")).toMatchObject({
      officeCode: "340000",
      matchedClass20Codes: ["3410100", "3410400"],
    });

    // Multi-office prefectures: Hokkaido (01*), Okinawa (47*), Kagoshima (46*)
    expect(resolveArea(AREA_MASTER_FIXTURE, "北海道帯広市")).toMatchObject({
      officeCode: "014030",
      forecastOfficeCode: "014100",
      class20Code: "0120700",
    });

    expect(resolveArea(AREA_MASTER_FIXTURE, "沖縄県石垣市")).toMatchObject({
      officeCode: "474000",
      class20Code: "4720700",
    });

    expect(resolveArea(AREA_MASTER_FIXTURE, "鹿児島県奄美市")).toMatchObject({
      officeCode: "460040",
      forecastOfficeCode: "460100",
      class20Code: "4622200",
    });

    expect(resolveArea(AREA_MASTER_FIXTURE, "沖縄県八重山")).toMatchObject({
      officeCode: "474000",
    });
    expect(searchAreas(AREA_MASTER_FIXTURE, "沖縄県八重山", 5)[0]).toMatchObject({
      code: "474000",
      level: "office",
    });

    // Exact office names starting with a prefecture name and spaced prefecture names must stay intact
    expect(resolveArea(AREA_MASTER_FIXTURE, "鹿児島県（奄美地方除く）")).toMatchObject({
      officeCode: "460100",
    });

    expect(resolveArea(AREA_MASTER_FIXTURE, "東京 都")).toMatchObject({
      officeCode: "130000",
    });

    expect(searchAreas(AREA_MASTER_FIXTURE, "東京都台東区", 5)[0]?.code).toBe("1310600");
    expect(searchAreas(AREA_MASTER_FIXTURE, "広島県福山市", 5)[0]?.code).toBe("3420700");
  });

  it("disambiguates same-name municipalities by prefecture and rejects mismatched prefecture pairs", () => {
    const tokyoFuchu = resolveArea(DUPLICATE_CITY_MASTER, "東京都府中市");
    expect(tokyoFuchu.officeCode).toBe("130000");
    expect(tokyoFuchu.class20Code).toBe("1320600");

    const hiroshimaFuchu = resolveArea(DUPLICATE_CITY_MASTER, "広島県府中市");
    expect(hiroshimaFuchu.officeCode).toBe("340000");
    expect(hiroshimaFuchu.class20Code).toBe("3420800");

    const hiroshimaFuchuSpaced = resolveArea(DUPLICATE_CITY_MASTER, "広島 府中市");
    expect(hiroshimaFuchuSpaced.officeCode).toBe("340000");
    expect(hiroshimaFuchuSpaced.class20Code).toBe("3420800");

    // Must not silently cross prefecture boundaries when the named city is not in that prefecture
    expect(() => resolveArea(AREA_MASTER_FIXTURE, "東京都福山市")).toThrow(AreaNotFoundError);
    expect(() => resolveArea(AREA_MASTER_FIXTURE, "広島県渋谷区")).toThrow(AreaNotFoundError);
  });
});
