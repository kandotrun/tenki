import { JmaAreaMaster, toForecastOfficeCode } from "./jma.js";

export interface ResolvedArea {
  query: string;
  officeCode: string;
  forecastOfficeCode: string;
  officeName: string;
  class10Code: string;
  class10Name: string;
  class20Code?: string;
  class20Name?: string;
  matchedClass20Codes?: string[];
  displayName: string;
  note?: string;
}

export interface AreaSearchHit {
  code: string;
  name: string;
  enName?: string;
  level: "office" | "class10" | "class20";
  officeCode: string;
  officeName: string;
  class10Code?: string;
  class10Name?: string;
}

export class AreaNotFoundError extends Error {
  readonly query: string;
  constructor(query: string) {
    super(`地域が見つかりません: "${query}" (list_areas または /v1/areas で検索してください)`);
    this.name = "AreaNotFoundError";
    this.query = query;
  }
}

interface AliasTarget {
  officeCode: string;
  class10Code?: string;
  class20Query?: string;
  note?: string;
}

const HOKKAIDO_NOTE =
  "北海道は8予報区に分かれます（代表: 石狩・空知・後志/札幌 016000）。旭川(012000)・函館(017000)・帯広/十勝(014030)・釧路(014100)・網走(013000)・室蘭(015000)・稚内(011000)も指定可。";

const OKINAWA_NOTE =
  "沖縄県は4予報区に分かれます（代表: 沖縄本島 471000）。大東島(472000)・宮古島(473000)・八重山/石垣(474000)も指定可。";

// Normalized lowercase/kana/kanji aliases -> JMA codes
const AREA_ALIASES: Record<string, AliasTarget> = {
  // Multi-office regions
  "北海道": { officeCode: "016000", class10Code: "016010", note: HOKKAIDO_NOTE },
  hokkaido: { officeCode: "016000", class10Code: "016010", note: HOKKAIDO_NOTE },
  "ほっかいどう": { officeCode: "016000", class10Code: "016010", note: HOKKAIDO_NOTE },
  "沖縄": { officeCode: "471000", class10Code: "471010", note: OKINAWA_NOTE },
  "沖縄県": { officeCode: "471000", class10Code: "471010", note: OKINAWA_NOTE },
  okinawa: { officeCode: "471000", class10Code: "471010", note: OKINAWA_NOTE },
  "おきなわ": { officeCode: "471000", class10Code: "471010", note: OKINAWA_NOTE },
  "鹿児島": { officeCode: "460100", class10Code: "460010" },
  "鹿児島県": { officeCode: "460100", class10Code: "460010" },
  kagoshima: { officeCode: "460100", class10Code: "460010" },
  "奄美": { officeCode: "460040", class10Code: "460040" },
  "奄美地方": { officeCode: "460040", class10Code: "460040" },
  amami: { officeCode: "460040", class10Code: "460040" },
  "十勝": { officeCode: "014030", class10Code: "014030" },
  tokachi: { officeCode: "014030", class10Code: "014030" },
  "帯広": { officeCode: "014030", class10Code: "014030", class20Query: "帯広市" },
  obihiro: { officeCode: "014030", class10Code: "014030", class20Query: "帯広市" },

  // Major cities (romaji & Japanese shortcuts)
  tokyo: { officeCode: "130000", class10Code: "130010" },
  hiroshima: { officeCode: "340000", class10Code: "340010" },
  osaka: { officeCode: "270000", class10Code: "270000" },
  kyoto: { officeCode: "260000", class10Code: "260010" },
  sapporo: { officeCode: "016000", class10Code: "016010", class20Query: "札幌市" },
  "札幌": { officeCode: "016000", class10Code: "016010", class20Query: "札幌市" },
  fukuoka: { officeCode: "400000", class10Code: "400010", class20Query: "福岡市" },
  nagoya: { officeCode: "230000", class10Code: "230010", class20Query: "名古屋市" },
  "名古屋": { officeCode: "230000", class10Code: "230010", class20Query: "名古屋市" },
  yokohama: { officeCode: "140000", class10Code: "140010" },
  "横浜": { officeCode: "140000", class10Code: "140010" },
  sendai: { officeCode: "040000", class10Code: "040010" },
  "仙台": { officeCode: "040000", class10Code: "040010" },
  naha: { officeCode: "471000", class10Code: "471010", class20Query: "那覇市" },
  "那覇": { officeCode: "471000", class10Code: "471010", class20Query: "那覇市" },
  kobe: { officeCode: "280000", class10Code: "280010" },
  "神戸": { officeCode: "280000", class10Code: "280010" },
  kawasaki: { officeCode: "140000", class10Code: "140010", class20Query: "川崎市" },
  saitama: { officeCode: "110000", class10Code: "110010" },
  chiba: { officeCode: "120000", class10Code: "120010" },
  shibuya: { officeCode: "130000", class10Code: "130010", class20Query: "渋谷区" },
  taito: { officeCode: "130000", class10Code: "130010", class20Query: "台東区" },
  shinjuku: { officeCode: "130000", class10Code: "130010", class20Query: "新宿区" },
  hakodate: { officeCode: "017000", class10Code: "017010", class20Query: "函館市" },
  "函館": { officeCode: "017000", class10Code: "017010", class20Query: "函館市" },
  asahikawa: { officeCode: "012000", class10Code: "012010", class20Query: "旭川市" },
  "旭川": { officeCode: "012000", class10Code: "012010", class20Query: "旭川市" },
  kushiro: { officeCode: "014100", class10Code: "014020" },
  ishigaki: { officeCode: "474000", class10Code: "474010", class20Query: "石垣市" },
  "石垣": { officeCode: "474000", class10Code: "474010", class20Query: "石垣市" },
  miyakojima: { officeCode: "473000", class10Code: "473000", class20Query: "宮古島市" },
  "宮古島": { officeCode: "473000", class10Code: "473000", class20Query: "宮古島市" },
  kanazawa: { officeCode: "170000", class10Code: "170010", class20Query: "金沢市" },
  "金沢": { officeCode: "170000", class10Code: "170010", class20Query: "金沢市" },
  matsuyama: { officeCode: "380000", class10Code: "380010", class20Query: "松山市" },
  kitakyushu: { officeCode: "400000", class10Code: "400020", class20Query: "北九州市" },

  // All remaining prefectures in romaji
  aomori: { officeCode: "020000" },
  iwate: { officeCode: "030000" },
  miyagi: { officeCode: "040000" },
  akita: { officeCode: "050000" },
  yamagata: { officeCode: "060000" },
  fukushima: { officeCode: "070000" },
  ibaraki: { officeCode: "080000" },
  tochigi: { officeCode: "090000" },
  gunma: { officeCode: "100000" },
  kanagawa: { officeCode: "140000" },
  niigata: { officeCode: "150000" },
  toyama: { officeCode: "160000" },
  ishikawa: { officeCode: "170000" },
  fukui: { officeCode: "180000" },
  yamanashi: { officeCode: "190000" },
  nagano: { officeCode: "200000" },
  gifu: { officeCode: "210000" },
  shizuoka: { officeCode: "220000" },
  aichi: { officeCode: "230000" },
  mie: { officeCode: "240000" },
  shiga: { officeCode: "250000" },
  hyogo: { officeCode: "280000" },
  nara: { officeCode: "290000" },
  wakayama: { officeCode: "300000" },
  tottori: { officeCode: "310000" },
  shimane: { officeCode: "320000" },
  okayama: { officeCode: "330000" },
  yamaguchi: { officeCode: "350000" },
  tokushima: { officeCode: "360000" },
  kagawa: { officeCode: "370000" },
  ehime: { officeCode: "380000" },
  kochi: { officeCode: "390000" },
  saga: { officeCode: "410000" },
  nagasaki: { officeCode: "420000" },
  kumamoto: { officeCode: "430000" },
  oita: { officeCode: "440000" },
  miyazaki: { officeCode: "450000" },
};

function normalizeQuery(raw: string): string {
  return raw
    .normalize("NFC")
    .replace(/[āīūēōĀĪŪĒŌ]/g, (ch) => ch.normalize("NFD").charAt(0))
    .trim()
    .replace(/[０-９Ａ-Ｚａ-ｚ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/\u3000/g, " ")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function stripPrefSuffix(name: string): string {
  if (name.length <= 2) return name;
  return name.replace(/[都府県]$/, "");
}

function cleanOfficeName(name: string): string {
  return name.replace(/（.*?）/g, "").trim();
}

function getPrimaryClass10(master: JmaAreaMaster, officeCode: string): { code: string; name: string } {
  const office = master.offices[officeCode];
  const firstChild = office?.children?.[0];
  if (firstChild && master.class10s[firstChild]) {
    return { code: firstChild, name: master.class10s[firstChild].name };
  }
  return { code: officeCode, name: office?.name ?? officeCode };
}

function climbFromClass20(
  master: JmaAreaMaster,
  class20Code: string,
): { officeCode: string; officeName: string; class10Code: string; class10Name: string } | null {
  const c20 = master.class20s[class20Code];
  if (!c20?.parent) return null;
  const c15 = master.class15s[c20.parent];
  if (!c15?.parent) return null;
  const c10Code = c15.parent;
  const c10 = master.class10s[c10Code];
  if (!c10?.parent) return null;
  const officeCode = c10.parent;
  const office = master.offices[officeCode];
  if (!office) return null;
  return {
    officeCode,
    officeName: office.name,
    class10Code: c10Code,
    class10Name: c10.name,
  };
}

function buildDisplayName(
  officeName: string,
  class10Name: string,
  class20Name?: string,
): string {
  const shortOffice = cleanOfficeName(officeName);
  const regionLabel =
    class10Name === shortOffice || class10Name === officeName
      ? shortOffice
      : `${shortOffice} ${class10Name}`;
  if (class20Name) {
    return `${class20Name}（${regionLabel}）`;
  }
  return regionLabel;
}

function buildResolvedFromOffice(
  query: string,
  master: JmaAreaMaster,
  officeCode: string,
  preferredClass10?: string,
  note?: string,
): ResolvedArea {
  const office = master.offices[officeCode];
  const primary =
    preferredClass10 && master.class10s[preferredClass10]
      ? { code: preferredClass10, name: master.class10s[preferredClass10].name }
      : getPrimaryClass10(master, officeCode);
  const officeName = office?.name ?? officeCode;
  return {
    query,
    officeCode,
    forecastOfficeCode: toForecastOfficeCode(officeCode),
    officeName,
    class10Code: primary.code,
    class10Name: primary.name,
    displayName: buildDisplayName(officeName, primary.name),
    ...(note ? { note } : {}),
  };
}

function compactJapanese(raw: string): string {
  return raw.replace(/[\s\u3000]+/g, "");
}

function buildPrefectureOfficeMap(master: JmaAreaMaster): {
  full: Map<string, Set<string>>;
  short: Map<string, Set<string>>;
} {
  const full = new Map<string, Set<string>>();
  const short = new Map<string, Set<string>>();
  const add = (map: Map<string, Set<string>>, key: string, code: string) => {
    const set = map.get(key) ?? new Set<string>();
    set.add(code);
    map.set(key, set);
  };

  for (const [code, node] of Object.entries(master.offices)) {
    if (code.startsWith("01")) {
      add(full, "北海道", code);
      add(short, "北海道", code);
    } else if (code.startsWith("46")) {
      add(full, "鹿児島県", code);
      add(short, "鹿児島", code);
    } else if (code.startsWith("47")) {
      add(full, "沖縄県", code);
      add(short, "沖縄", code);
    } else {
      const clean = cleanOfficeName(node.name);
      if (/[都府県]$/.test(clean)) {
        add(full, clean, code);
        const stripped = stripPrefSuffix(clean);
        if (stripped !== clean) {
          add(short, stripped, code);
        }
      }
    }
  }
  return { full, short };
}

function hasCompactedDirectAreaMatch(master: JmaAreaMaster, jaCompact: string): boolean {
  for (const node of Object.values(master.offices)) {
    if (node.name === jaCompact || cleanOfficeName(node.name) === jaCompact) {
      return true;
    }
  }
  for (const node of Object.values(master.class10s)) {
    const stripped = node.name.replace(/地方$/, "");
    if (node.name === jaCompact || (stripped.length >= 2 && stripped === jaCompact)) {
      return true;
    }
  }
  for (const node of Object.values(master.class20s)) {
    if (
      node.name === jaCompact ||
      (node.kana && node.kana === jaCompact) ||
      (jaCompact.length >= 2 && node.name.startsWith(jaCompact))
    ) {
      return true;
    }
  }
  return false;
}

function extractPrefectureScope(
  master: JmaAreaMaster,
  query: string,
): { officeCodes: Set<string>; remainder: string } | null {
  const { full, short } = buildPrefectureOfficeMap(master);
  const jaCompact = compactJapanese(query);

  // Do not split queries that already match a prefecture or exact JMA office name (e.g. "東京 都", "鹿児島県（奄美地方除く）").
  if (full.has(jaCompact)) {
    return null;
  }
  for (const node of Object.values(master.offices)) {
    if (node.name === jaCompact || cleanOfficeName(node.name) === jaCompact) {
      return null;
    }
  }

  // 1. Full prefecture prefix with or without space (e.g. 東京都台東区, 広島県 広島市西区, 北海道帯広市)
  const fullNames = [...full.keys()].sort((a, b) => b.length - a.length);
  for (const prefName of fullNames) {
    if (jaCompact.startsWith(prefName) && jaCompact.length > prefName.length) {
      return {
        officeCodes: full.get(prefName)!,
        remainder: jaCompact.slice(prefName.length),
      };
    }
  }

  // 2. Whitespace-separated short prefecture + sub-area (e.g. 広島 府中市, 東京 渋谷区),
  //    but only when the compacted query is not itself a valid municipality/region (e.g. "広島 市" -> "広島市").
  const tokens = query
    .replace(/\u3000/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length >= 2 && !hasCompactedDirectAreaMatch(master, jaCompact)) {
    const head = tokens[0]!;
    const officeCodes = full.get(head) ?? short.get(head);
    const remainder = tokens.slice(1).join("");
    if (officeCodes && remainder.length > 0 && !/^[都府県市区町村]$/.test(remainder)) {
      return { officeCodes, remainder };
    }
  }

  return null;
}

function resolveWithinOffices(
  master: JmaAreaMaster,
  originalQuery: string,
  remainder: string,
  officeCodes: ReadonlySet<string>,
): ResolvedArea | null {
  const remNorm = normalizeQuery(remainder);

  // 0. Exact match on offices within multi-office prefectures (e.g. 沖縄県八重山, 鹿児島県奄美)
  for (const officeCode of officeCodes) {
    const node = master.offices[officeCode];
    if (!node) continue;
    const clean = cleanOfficeName(node.name);
    const stripped = clean.replace(/地方$/, "");
    if (
      node.name === remainder ||
      clean === remainder ||
      (stripped.length >= 2 && stripped === remainder) ||
      (node.enName && node.enName.toLowerCase() === remNorm)
    ) {
      return buildResolvedFromOffice(originalQuery, master, officeCode);
    }
  }

  // 1. Exact match on class10s within scoped offices
  for (const [code, node] of Object.entries(master.class10s)) {
    const officeCode = node.parent ?? code;
    if (!officeCodes.has(officeCode)) continue;
    const stripped = node.name.replace(/地方$/, "");
    if (
      node.name === remainder ||
      (stripped.length >= 2 && stripped === remainder) ||
      (node.enName && node.enName.toLowerCase() === remNorm)
    ) {
      return buildResolvedFromOffice(originalQuery, master, officeCode, code);
    }
  }

  // 2. Exact or suffix-expanded match on class20s within scoped offices
  const candidateNames = new Set([remainder]);
  if (!/[市区町村]$/.test(remainder) && !/^[a-z0-9\s-]+$/i.test(remainder)) {
    candidateNames.add(`${remainder}市`);
    candidateNames.add(`${remainder}区`);
    candidateNames.add(`${remainder}町`);
    candidateNames.add(`${remainder}村`);
  }

  for (const [code, node] of Object.entries(master.class20s)) {
    if (
      !candidateNames.has(node.name) &&
      !(node.enName && node.enName.toLowerCase() === remNorm) &&
      !(node.kana && node.kana === remainder)
    ) {
      continue;
    }
    const climbed = climbFromClass20(master, code);
    if (climbed && officeCodes.has(climbed.officeCode)) {
      return {
        query: originalQuery,
        officeCode: climbed.officeCode,
        forecastOfficeCode: toForecastOfficeCode(climbed.officeCode),
        officeName: climbed.officeName,
        class10Code: climbed.class10Code,
        class10Name: climbed.class10Name,
        class20Code: code,
        class20Name: node.name,
        displayName: buildDisplayName(climbed.officeName, climbed.class10Name, node.name),
      };
    }
  }

  // 3. Prefix match on class20s for ward-split cities within scoped offices
  const prefixQueries = [remainder];
  if (!/[市区町村]$/.test(remainder) && !/^[a-z0-9\s-]+$/i.test(remainder)) {
    prefixQueries.push(`${remainder}市`);
  }
  for (const pq of prefixQueries) {
    if (pq.length < 2) continue;
    const matched = Object.entries(master.class20s).filter(([code, node]) => {
      if (!node.name.startsWith(pq)) return false;
      const climbed = climbFromClass20(master, code);
      return climbed !== null && officeCodes.has(climbed.officeCode);
    });
    if (matched.length > 0) {
      const [firstCode, firstNode] = matched[0];
      const climbed = climbFromClass20(master, firstCode)!;
      if (matched.length === 1) {
        return {
          query: originalQuery,
          officeCode: climbed.officeCode,
          forecastOfficeCode: toForecastOfficeCode(climbed.officeCode),
          officeName: climbed.officeName,
          class10Code: climbed.class10Code,
          class10Name: climbed.class10Name,
          class20Code: firstCode,
          class20Name: firstNode.name,
          displayName: buildDisplayName(climbed.officeName, climbed.class10Name, firstNode.name),
        };
      }
      return {
        query: originalQuery,
        officeCode: climbed.officeCode,
        forecastOfficeCode: toForecastOfficeCode(climbed.officeCode),
        officeName: climbed.officeName,
        class10Code: climbed.class10Code,
        class10Name: climbed.class10Name,
        matchedClass20Codes: matched.map(([c]) => c),
        displayName: buildDisplayName(climbed.officeName, climbed.class10Name, pq),
      };
    }
  }

  // 4. Substring fallback within scoped offices
  for (const [code, node] of Object.entries(master.class10s)) {
    const officeCode = node.parent ?? code;
    if (!officeCodes.has(officeCode)) continue;
    if (node.name.includes(remainder) || (node.enName && node.enName.toLowerCase().includes(remNorm))) {
      return buildResolvedFromOffice(originalQuery, master, officeCode, code);
    }
  }

  for (const [code, node] of Object.entries(master.class20s)) {
    if (
      !node.name.includes(remainder) &&
      !(node.enName && node.enName.toLowerCase().includes(remNorm)) &&
      !(node.kana && node.kana.includes(remainder))
    ) {
      continue;
    }
    const climbed = climbFromClass20(master, code);
    if (climbed && officeCodes.has(climbed.officeCode)) {
      return {
        query: originalQuery,
        officeCode: climbed.officeCode,
        forecastOfficeCode: toForecastOfficeCode(climbed.officeCode),
        officeName: climbed.officeName,
        class10Code: climbed.class10Code,
        class10Name: climbed.class10Name,
        class20Code: code,
        class20Name: node.name,
        displayName: buildDisplayName(climbed.officeName, climbed.class10Name, node.name),
      };
    }
  }

  return null;
}

export function resolveArea(master: JmaAreaMaster, rawQuery: string): ResolvedArea {
  const query = rawQuery.trim();
  if (!query) {
    throw new AreaNotFoundError(rawQuery);
  }
  const norm = normalizeQuery(query);
  const compact = norm.replace(/\s+/g, "");
  const jaCompact = compactJapanese(query);

  // 1. Direct JMA code match (office 6-digit, class10 6-digit, class20 7-digit)
  if (/^\d{6,7}$/.test(compact)) {
    if (master.offices[compact]) {
      return buildResolvedFromOffice(query, master, compact);
    }
    if (master.class10s[compact]) {
      const c10 = master.class10s[compact];
      const officeCode = c10.parent ?? compact;
      return buildResolvedFromOffice(query, master, officeCode, compact);
    }
    if (master.class20s[compact]) {
      const climbed = climbFromClass20(master, compact);
      if (climbed) {
        const c20Name = master.class20s[compact].name;
        return {
          query,
          officeCode: climbed.officeCode,
          forecastOfficeCode: toForecastOfficeCode(climbed.officeCode),
          officeName: climbed.officeName,
          class10Code: climbed.class10Code,
          class10Name: climbed.class10Name,
          class20Code: compact,
          class20Name: c20Name,
          displayName: buildDisplayName(climbed.officeName, climbed.class10Name, c20Name),
        };
      }
    }
    throw new AreaNotFoundError(query);
  }

  // 2. Built-in alias table (romaji, Hokkaido/Okinawa defaults, major cities)
  const alias = AREA_ALIASES[compact] ?? AREA_ALIASES[norm];
  if (alias && master.offices[alias.officeCode]) {
    if (alias.class20Query) {
      const c20Entry = Object.entries(master.class20s).find(
        ([, node]) => node.name === alias.class20Query,
      );
      if (c20Entry) {
        const [c20Code, c20Node] = c20Entry;
        const climbed = climbFromClass20(master, c20Code);
        if (climbed) {
          return {
            query,
            officeCode: climbed.officeCode,
            forecastOfficeCode: toForecastOfficeCode(climbed.officeCode),
            officeName: climbed.officeName,
            class10Code: climbed.class10Code,
            class10Name: climbed.class10Name,
            class20Code: c20Code,
            class20Name: c20Node.name,
            displayName: buildDisplayName(climbed.officeName, climbed.class10Name, c20Node.name),
            ...(alias.note ? { note: alias.note } : {}),
          };
        }
      }
    }
    return buildResolvedFromOffice(query, master, alias.officeCode, alias.class10Code, alias.note);
  }

  // 2.5 Prefecture-qualified queries (e.g. 東京都台東区, 広島県 広島市西区, 東京都府中市 vs 広島県府中市)
  const prefScope = extractPrefectureScope(master, query);
  if (prefScope) {
    const scoped = resolveWithinOffices(master, query, prefScope.remainder, prefScope.officeCodes);
    if (scoped) return scoped;
    throw new AreaNotFoundError(query);
  }

  // 3. Exact match on offices (with or without 都/府/県, or enName)
  for (const [code, node] of Object.entries(master.offices)) {
    const clean = cleanOfficeName(node.name);
    const stripped = stripPrefSuffix(clean);
    if (
      node.name === jaCompact ||
      clean === jaCompact ||
      stripped === jaCompact ||
      (node.enName && node.enName.toLowerCase() === norm)
    ) {
      return buildResolvedFromOffice(query, master, code);
    }
  }

  // 4. Exact match on class10s (e.g., 東京地方, 小笠原諸島, 伊豆諸島北部, 石狩地方)
  for (const [code, node] of Object.entries(master.class10s)) {
    const stripped = node.name.replace(/地方$/, "");
    if (
      node.name === jaCompact ||
      (stripped.length >= 2 && stripped === jaCompact) ||
      (node.enName && node.enName.toLowerCase() === norm)
    ) {
      const officeCode = node.parent ?? code;
      return buildResolvedFromOffice(query, master, officeCode, code);
    }
  }

  // 5. Exact or suffix-expanded match on class20s (e.g., 台東区, 渋谷区, 広島市西区, 札幌 -> 札幌市)
  const candidateNames = new Set([jaCompact]);
  if (!/[市区町村]$/.test(jaCompact) && !/^[a-z0-9\s-]+$/i.test(jaCompact)) {
    candidateNames.add(`${jaCompact}市`);
    candidateNames.add(`${jaCompact}区`);
    candidateNames.add(`${jaCompact}町`);
    candidateNames.add(`${jaCompact}村`);
  }

  for (const [code, node] of Object.entries(master.class20s)) {
    if (
      candidateNames.has(node.name) ||
      (node.enName && node.enName.toLowerCase() === norm) ||
      (node.kana && node.kana === jaCompact)
    ) {
      const climbed = climbFromClass20(master, code);
      if (climbed) {
        return {
          query,
          officeCode: climbed.officeCode,
          forecastOfficeCode: toForecastOfficeCode(climbed.officeCode),
          officeName: climbed.officeName,
          class10Code: climbed.class10Code,
          class10Name: climbed.class10Name,
          class20Code: code,
          class20Name: node.name,
          displayName: buildDisplayName(climbed.officeName, climbed.class10Name, node.name),
        };
      }
    }
  }

  // 6. Prefix match on class20s for ward-split cities (e.g., 広島市 -> 広島市中区..西区, 神戸市, 仙台市, 横浜市)
  const prefixQueries = [jaCompact];
  if (!/[市区町村]$/.test(jaCompact) && !/^[a-z0-9\s-]+$/i.test(jaCompact)) {
    prefixQueries.push(`${jaCompact}市`);
  }
  for (const pq of prefixQueries) {
    if (pq.length < 2) continue;
    const matched = Object.entries(master.class20s).filter(([, node]) =>
      node.name.startsWith(pq),
    );
    if (matched.length > 0) {
      const [firstCode, firstNode] = matched[0];
      const climbed = climbFromClass20(master, firstCode);
      if (climbed) {
        if (matched.length === 1) {
          return {
            query,
            officeCode: climbed.officeCode,
            forecastOfficeCode: toForecastOfficeCode(climbed.officeCode),
            officeName: climbed.officeName,
            class10Code: climbed.class10Code,
            class10Name: climbed.class10Name,
            class20Code: firstCode,
            class20Name: firstNode.name,
            displayName: buildDisplayName(climbed.officeName, climbed.class10Name, firstNode.name),
          };
        }
        return {
          query,
          officeCode: climbed.officeCode,
          forecastOfficeCode: toForecastOfficeCode(climbed.officeCode),
          officeName: climbed.officeName,
          class10Code: climbed.class10Code,
          class10Name: climbed.class10Name,
          matchedClass20Codes: matched.map(([c]) => c),
          displayName: buildDisplayName(climbed.officeName, climbed.class10Name, pq),
        };
      }
    }
  }

  // 7. Substring fallback across offices -> class10s -> class20s
  for (const [code, node] of Object.entries(master.offices)) {
    if (
      node.name.includes(jaCompact) ||
      (node.enName && node.enName.toLowerCase().includes(norm))
    ) {
      return buildResolvedFromOffice(query, master, code);
    }
  }

  for (const [code, node] of Object.entries(master.class10s)) {
    if (
      node.name.includes(jaCompact) ||
      (node.enName && node.enName.toLowerCase().includes(norm))
    ) {
      const officeCode = node.parent ?? code;
      return buildResolvedFromOffice(query, master, officeCode, code);
    }
  }

  for (const [code, node] of Object.entries(master.class20s)) {
    if (
      node.name.includes(jaCompact) ||
      (node.enName && node.enName.toLowerCase().includes(norm)) ||
      (node.kana && node.kana.includes(jaCompact))
    ) {
      const climbed = climbFromClass20(master, code);
      if (climbed) {
        return {
          query,
          officeCode: climbed.officeCode,
          forecastOfficeCode: toForecastOfficeCode(climbed.officeCode),
          officeName: climbed.officeName,
          class10Code: climbed.class10Code,
          class10Name: climbed.class10Name,
          class20Code: code,
          class20Name: node.name,
          displayName: buildDisplayName(climbed.officeName, climbed.class10Name, node.name),
        };
      }
    }
  }

  throw new AreaNotFoundError(query);
}

export function searchAreas(
  master: JmaAreaMaster,
  rawQuery?: string,
  limit = 30,
): AreaSearchHit[] {
  const query = rawQuery?.trim() ?? "";

  if (!query) {
    return Object.entries(master.offices)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(0, limit)
      .map(([code, node]) => ({
        code,
        name: node.name,
        enName: node.enName,
        level: "office" as const,
        officeCode: code,
        officeName: node.name,
      }));
  }

  const norm = normalizeQuery(query);
  const compact = norm.replace(/\s+/g, "");
  const prefScope = extractPrefectureScope(master, query);
  const effectiveJa = prefScope ? prefScope.remainder : compactJapanese(query);
  const effectiveNorm = prefScope ? normalizeQuery(prefScope.remainder) : norm;
  const scopedOffices = prefScope?.officeCodes ?? null;
  const scored: Array<{ score: number; hit: AreaSearchHit }> = [];
  const seen = new Set<string>();

  const addHit = (score: number, hit: AreaSearchHit) => {
    const key = `${hit.level}:${hit.code}`;
    if (seen.has(key)) return;
    seen.add(key);
    scored.push({ score, hit });
  };

  // Alias match boost
  if (!scopedOffices) {
    const alias = AREA_ALIASES[compact] ?? AREA_ALIASES[norm];
    if (alias && master.offices[alias.officeCode]) {
      const office = master.offices[alias.officeCode];
      addHit(100, {
        code: alias.officeCode,
        name: office.name,
        enName: office.enName,
        level: "office",
        officeCode: alias.officeCode,
        officeName: office.name,
      });
    }
  }

  for (const [code, node] of Object.entries(master.offices)) {
    if (scopedOffices && !scopedOffices.has(code)) continue;
    const en = node.enName?.toLowerCase() ?? "";
    const clean = cleanOfficeName(node.name);
    const stripped = stripPrefSuffix(clean);
    const strippedRegion = clean.replace(/地方$/, "");
    if (
      code === compact ||
      node.name === effectiveJa ||
      clean === effectiveJa ||
      stripped === effectiveJa ||
      (strippedRegion.length >= 2 && strippedRegion === effectiveJa) ||
      en === effectiveNorm
    ) {
      addHit(95, {
        code,
        name: node.name,
        enName: node.enName,
        level: "office",
        officeCode: code,
        officeName: node.name,
      });
    } else if (node.name.includes(effectiveJa) || en.includes(effectiveNorm)) {
      addHit(80, {
        code,
        name: node.name,
        enName: node.enName,
        level: "office",
        officeCode: code,
        officeName: node.name,
      });
    }
  }

  for (const [code, node] of Object.entries(master.class10s)) {
    const en = node.enName?.toLowerCase() ?? "";
    const officeCode = node.parent ?? code;
    if (scopedOffices && !scopedOffices.has(officeCode)) continue;
    const officeName = master.offices[officeCode]?.name ?? officeCode;
    if (code === compact || node.name === effectiveJa || en === effectiveNorm) {
      addHit(85, {
        code,
        name: node.name,
        enName: node.enName,
        level: "class10",
        officeCode,
        officeName,
        class10Code: code,
        class10Name: node.name,
      });
    } else if (node.name.includes(effectiveJa) || en.includes(effectiveNorm)) {
      addHit(70, {
        code,
        name: node.name,
        enName: node.enName,
        level: "class10",
        officeCode,
        officeName,
        class10Code: code,
        class10Name: node.name,
      });
    }
  }

  for (const [code, node] of Object.entries(master.class20s)) {
    const en = node.enName?.toLowerCase() ?? "";
    const kana = node.kana ?? "";
    let score = 0;
    if (code === compact || node.name === effectiveJa || en === effectiveNorm || kana === effectiveJa) {
      score = 90;
    } else if (node.name.startsWith(effectiveJa) || en.startsWith(effectiveNorm)) {
      score = 65;
    } else if (node.name.includes(effectiveJa) || en.includes(effectiveNorm) || kana.includes(effectiveJa)) {
      score = 50;
    }
    if (score > 0) {
      const climbed = climbFromClass20(master, code);
      if (climbed && (!scopedOffices || scopedOffices.has(climbed.officeCode))) {
        addHit(score, {
          code,
          name: node.name,
          enName: node.enName,
          level: "class20",
          officeCode: climbed.officeCode,
          officeName: climbed.officeName,
          class10Code: climbed.class10Code,
          class10Name: climbed.class10Name,
        });
      }
    }
  }

  return scored
    .sort((a, b) => b.score - a.score || a.hit.code.localeCompare(b.hit.code))
    .slice(0, limit)
    .map((s) => s.hit);
}
