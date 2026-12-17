import { describe, expect, it } from "vitest";
import { AreaNotFoundError, resolveArea, searchAreas } from "../src/area.js";
import { fetchJmaJson, JmaUpstreamError } from "../src/jma.js";
import { AREA_MASTER_FIXTURE } from "./fixtures.js";

describe("resolveArea", () => {
  it("resolves direct 6-digit office, class10, and 7-digit class20 codes", () => {
    const tokyo = resolveArea(AREA_MASTER_FIXTURE, "130000");
    expect(tokyo.officeCode).toBe("130000");
    expect(tokyo.class10Code).toBe("130010");

    const ogasawara = resolveArea(AREA_MASTER_FIXTURE, "130040");
    expect(ogasawara.officeCode).toBe("130000");
    expect(ogasawara.class10Code).toBe("130040");
    expect(ogasawara.class10Name).toBe("小笠原諸島");

    const taito = resolveArea(AREA_MASTER_FIXTURE, "1310600");
    expect(taito.officeCode).toBe("130000");
    expect(taito.class10Code).toBe("130010");
    expect(taito.class20Code).toBe("1310600");
    expect(taito.class20Name).toBe("台東区");
  });

  it("resolves prefectures with or without 都/道/府/県 and focuses on primary class10", () => {
    for (const q of ["東京", "東京都"]) {
      const r = resolveArea(AREA_MASTER_FIXTURE, q);
      expect(r.officeCode).toBe("130000");
      expect(r.class10Code).toBe("130010");
    }
    for (const q of ["広島", "広島県"]) {
      const r = resolveArea(AREA_MASTER_FIXTURE, q);
      expect(r.officeCode).toBe("340000");
      expect(r.class10Code).toBe("340010");
    }
    expect(resolveArea(AREA_MASTER_FIXTURE, "大阪").officeCode).toBe("270000");
    expect(resolveArea(AREA_MASTER_FIXTURE, "京都府").officeCode).toBe("260000");
  });

  it("handles Hokkaido, Okinawa, Kagoshima, Amami, and Tokachi multi-office regions", () => {
    const hokkaido = resolveArea(AREA_MASTER_FIXTURE, "北海道");
    expect(hokkaido.officeCode).toBe("016000");
    expect(hokkaido.class10Code).toBe("016010");
    expect(hokkaido.note).toContain("8予報区");

    const okinawa = resolveArea(AREA_MASTER_FIXTURE, "沖縄");
    expect(okinawa.officeCode).toBe("471000");
    expect(okinawa.class10Code).toBe("471010");
    expect(okinawa.note).toContain("4予報区");

    const kagoshima = resolveArea(AREA_MASTER_FIXTURE, "鹿児島");
    expect(kagoshima.officeCode).toBe("460100");
    expect(kagoshima.class10Code).toBe("460010");

    const amami = resolveArea(AREA_MASTER_FIXTURE, "奄美");
    expect(amami.officeCode).toBe("460040");
    expect(amami.forecastOfficeCode).toBe("460100");
    expect(amami.class10Code).toBe("460040");

    const obihiro = resolveArea(AREA_MASTER_FIXTURE, "帯広");
    expect(obihiro.officeCode).toBe("014030");
    expect(obihiro.forecastOfficeCode).toBe("014100");
    expect(obihiro.class20Code).toBe("0120700");
  });

  it("resolves municipalities and ward-split cities to exact class10/class20", () => {
    const hiroshimaCity = resolveArea(AREA_MASTER_FIXTURE, "広島市");
    expect(hiroshimaCity.officeCode).toBe("340000");
    expect(hiroshimaCity.class10Code).toBe("340010");
    expect(hiroshimaCity.matchedClass20Codes).toEqual(["3410100", "3410400"]);

    const nishiKu = resolveArea(AREA_MASTER_FIXTURE, "広島市西区");
    expect(nishiKu.officeCode).toBe("340000");
    expect(nishiKu.class10Code).toBe("340010");
    expect(nishiKu.class20Code).toBe("3410400");

    const taito = resolveArea(AREA_MASTER_FIXTURE, "台東区");
    expect(taito.officeCode).toBe("130000");
    expect(taito.class10Code).toBe("130010");
    expect(taito.class20Code).toBe("1310600");

    const shibuya = resolveArea(AREA_MASTER_FIXTURE, "渋谷区");
    expect(shibuya.officeCode).toBe("130000");
    expect(shibuya.class20Code).toBe("1311300");

    expect(resolveArea(AREA_MASTER_FIXTURE, "札幌").officeCode).toBe("016000");
    expect(resolveArea(AREA_MASTER_FIXTURE, "那覇").officeCode).toBe("471000");
    expect(resolveArea(AREA_MASTER_FIXTURE, "仙台").officeCode).toBe("040000");
    expect(resolveArea(AREA_MASTER_FIXTURE, "横浜").officeCode).toBe("140000");
    expect(resolveArea(AREA_MASTER_FIXTURE, "名古屋").officeCode).toBe("230000");
    expect(resolveArea(AREA_MASTER_FIXTURE, "神戸").officeCode).toBe("280000");
    expect(resolveArea(AREA_MASTER_FIXTURE, "福岡").officeCode).toBe("400000");
  });

  it("resolves English/romaji names case-insensitively", () => {
    expect(resolveArea(AREA_MASTER_FIXTURE, "tokyo").officeCode).toBe("130000");
    expect(resolveArea(AREA_MASTER_FIXTURE, "Hiroshima").officeCode).toBe("340000");
    expect(resolveArea(AREA_MASTER_FIXTURE, "OSAKA").officeCode).toBe("270000");
    expect(resolveArea(AREA_MASTER_FIXTURE, "kyoto").officeCode).toBe("260000");
    expect(resolveArea(AREA_MASTER_FIXTURE, "sapporo").officeCode).toBe("016000");
    expect(resolveArea(AREA_MASTER_FIXTURE, "fukuoka").officeCode).toBe("400000");
    expect(resolveArea(AREA_MASTER_FIXTURE, "nagoya").officeCode).toBe("230000");
    expect(resolveArea(AREA_MASTER_FIXTURE, "yokohama").officeCode).toBe("140000");
    expect(resolveArea(AREA_MASTER_FIXTURE, "sendai").officeCode).toBe("040000");
    expect(resolveArea(AREA_MASTER_FIXTURE, "naha").officeCode).toBe("471000");
  });

  it("throws AreaNotFoundError for unknown queries", () => {
    expect(() => resolveArea(AREA_MASTER_FIXTURE, "アトランティス")).toThrow(AreaNotFoundError);
    expect(() => resolveArea(AREA_MASTER_FIXTURE, "999999")).toThrow(AreaNotFoundError);
  });
});

describe("searchAreas", () => {
  it("lists offices when query is omitted", () => {
    const all = searchAreas(AREA_MASTER_FIXTURE);
    expect(all.length).toBe(Object.keys(AREA_MASTER_FIXTURE.offices).length);
    expect(all.every((h) => h.level === "office")).toBe(true);
  });

  it("searches offices and municipalities by Japanese or romaji", () => {
    const hits = searchAreas(AREA_MASTER_FIXTURE, "広島", 10);
    expect(hits.some((h) => h.code === "340000")).toBe(true);
    expect(hits.some((h) => h.code === "3410400")).toBe(true);

    const romaji = searchAreas(AREA_MASTER_FIXTURE, "tokyo", 5);
    expect(romaji[0].officeCode).toBe("130000");
  });
});

describe("JMA codes entered with a Japanese keyboard", () => {
  it("resolves mixed-width municipality codes without changing the original query", () => {
    const area = resolveArea(AREA_MASTER_FIXTURE, "１３１ ０60０");
    expect(area.query).toBe("１３１ ０60０");
    expect(area.class20Code).toBe("1310600");
    expect(area.officeCode).toBe("130000");
  });

  it("finds forecast areas by full-width code in search results", () => {
    expect(searchAreas(AREA_MASTER_FIXTURE, "１３００４０")[0]).toMatchObject({
      code: "130040",
      name: "小笠原諸島",
    });
  });
});

it("keeps only the highest ranked match when the area limit is one", () => {
  const matches = searchAreas(AREA_MASTER_FIXTURE, "広島");
  expect(matches.length).toBeGreaterThan(1);
  expect(searchAreas(AREA_MASTER_FIXTURE, "広島", 1)).toEqual(matches.slice(0, 1));
});

it("resolves full-width romaji area names and wraps non-JSON JMA responses as JmaUpstreamError", async () => {
  expect(resolveArea(AREA_MASTER_FIXTURE, "ＴＯＫＹＯ").officeCode).toBe("130000");
  expect(resolveArea(AREA_MASTER_FIXTURE, "ｈｉｒｏｓｈｉｍａ").officeCode).toBe("340000");
  expect(searchAreas(AREA_MASTER_FIXTURE, "Ｔｏｋｙｏ", 3)[0]?.officeCode).toBe("130000");

  const htmlFetcher = async () => new Response("<html>Maintenance</html>", { status: 200 });
  await expect(fetchJmaJson("https://example.invalid/jma.json", 60, htmlFetcher)).rejects.toBeInstanceOf(
    JmaUpstreamError,
  );
});
