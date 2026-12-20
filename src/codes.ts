// Official JMA weather telop codes verified from:
// https://www.jma.go.jp/bosai/forecast/js/forecast_const.js
export const WEATHER_CODES: Record<string, string> = {
  "100": "晴",
  "101": "晴時々曇",
  "102": "晴一時雨",
  "103": "晴時々雨",
  "104": "晴一時雪",
  "105": "晴時々雪",
  "106": "晴一時雨か雪",
  "107": "晴時々雨か雪",
  "108": "晴一時雨か雷雨",
  "110": "晴後時々曇",
  "111": "晴後曇",
  "112": "晴後一時雨",
  "113": "晴後時々雨",
  "114": "晴後雨",
  "115": "晴後一時雪",
  "116": "晴後時々雪",
  "117": "晴後雪",
  "118": "晴後雨か雪",
  "119": "晴後雨か雷雨",
  "120": "晴朝夕一時雨",
  "121": "晴朝の内一時雨",
  "122": "晴夕方一時雨",
  "123": "晴山沿い雷雨",
  "124": "晴山沿い雪",
  "125": "晴午後は雷雨",
  "126": "晴昼頃から雨",
  "127": "晴夕方から雨",
  "128": "晴夜は雨",
  "130": "朝の内霧後晴",
  "131": "晴明け方霧",
  "132": "晴朝夕曇",
  "140": "晴時々雨で雷を伴う",
  "160": "晴一時雪か雨",
  "170": "晴時々雪か雨",
  "181": "晴後雪か雨",
  "200": "曇",
  "201": "曇時々晴",
  "202": "曇一時雨",
  "203": "曇時々雨",
  "204": "曇一時雪",
  "205": "曇時々雪",
  "206": "曇一時雨か雪",
  "207": "曇時々雨か雪",
  "208": "曇一時雨か雷雨",
  "209": "霧",
  "210": "曇後時々晴",
  "211": "曇後晴",
  "212": "曇後一時雨",
  "213": "曇後時々雨",
  "214": "曇後雨",
  "215": "曇後一時雪",
  "216": "曇後時々雪",
  "217": "曇後雪",
  "218": "曇後雨か雪",
  "219": "曇後雨か雷雨",
  "220": "曇朝夕一時雨",
  "221": "曇朝の内一時雨",
  "222": "曇夕方一時雨",
  "223": "曇日中時々晴",
  "224": "曇昼頃から雨",
  "225": "曇夕方から雨",
  "226": "曇夜は雨",
  "228": "曇昼頃から雪",
  "229": "曇夕方から雪",
  "230": "曇夜は雪",
  "231": "曇海上海岸は霧か霧雨",
  "240": "曇時々雨で雷を伴う",
  "250": "曇時々雪で雷を伴う",
  "260": "曇一時雪か雨",
  "270": "曇時々雪か雨",
  "281": "曇後雪か雨",
  "300": "雨",
  "301": "雨時々晴",
  "302": "雨時々止む",
  "303": "雨時々雪",
  "304": "雨か雪",
  "306": "大雨",
  "308": "雨で暴風を伴う",
  "309": "雨一時雪",
  "311": "雨後晴",
  "313": "雨後曇",
  "314": "雨後時々雪",
  "315": "雨後雪",
  "316": "雨か雪後晴",
  "317": "雨か雪後曇",
  "320": "朝の内雨後晴",
  "321": "朝の内雨後曇",
  "322": "雨朝晩一時雪",
  "323": "雨昼頃から晴",
  "324": "雨夕方から晴",
  "325": "雨夜は晴",
  "326": "雨夕方から雪",
  "327": "雨夜は雪",
  "328": "雨一時強く降る",
  "329": "雨一時みぞれ",
  "340": "雪か雨",
  "350": "雨で雷を伴う",
  "361": "雪か雨後晴",
  "371": "雪か雨後曇",
  "400": "雪",
  "401": "雪時々晴",
  "402": "雪時々止む",
  "403": "雪時々雨",
  "405": "大雪",
  "406": "風雪強い",
  "407": "暴風雪",
  "409": "雪一時雨",
  "411": "雪後晴",
  "413": "雪後曇",
  "414": "雪後雨",
  "420": "朝の内雪後晴",
  "421": "朝の内雪後曇",
  "422": "雪昼頃から雨",
  "423": "雪夕方から雨",
  "425": "雪一時強く降る",
  "426": "雪後みぞれ",
  "427": "雪一時みぞれ",
  "450": "雪で雷を伴う",
};

export function decodeWeatherCode(code: string | undefined): string {
  if (!code) return "-";
  return WEATHER_CODES[code] ?? `不明(${code})`;
}

export type WarningSeverity = "特別警報" | "危険警報" | "警報" | "注意報";

export interface WarningCodeInfo {
  code: string;
  name: string;
  severity: WarningSeverity;
  rank: 4 | 3 | 2 | 1;
}

// Official JMA warning/advisory codes verified from https://www.jma.go.jp/bosai/warning/
// Includes both classic codes (02-38) and 2026 Level 4/5 codes (09, 29, 39, 43, 48, 49).
export const WARNING_CODES: Record<string, WarningCodeInfo> = {
  // 特別警報 (Level 5)
  "32": { code: "32", name: "暴風雪特別警報", severity: "特別警報", rank: 4 },
  "33": { code: "33", name: "大雨特別警報", severity: "特別警報", rank: 4 },
  "35": { code: "35", name: "暴風特別警報", severity: "特別警報", rank: 4 },
  "36": { code: "36", name: "大雪特別警報", severity: "特別警報", rank: 4 },
  "37": { code: "37", name: "波浪特別警報", severity: "特別警報", rank: 4 },
  "38": { code: "38", name: "高潮特別警報", severity: "特別警報", rank: 4 },
  "39": { code: "39", name: "土砂災害特別警報", severity: "特別警報", rank: 4 },

  // 危険警報 (Level 4, JMA 2026)
  "43": { code: "43", name: "大雨危険警報", severity: "危険警報", rank: 3 },
  "48": { code: "48", name: "高潮危険警報", severity: "危険警報", rank: 3 },
  "49": { code: "49", name: "土砂災害危険警報", severity: "危険警報", rank: 3 },

  // 警報 (Level 3)
  "02": { code: "02", name: "暴風雪警報", severity: "警報", rank: 2 },
  "03": { code: "03", name: "大雨警報", severity: "警報", rank: 2 },
  "04": { code: "04", name: "洪水警報", severity: "警報", rank: 2 },
  "05": { code: "05", name: "暴風警報", severity: "警報", rank: 2 },
  "06": { code: "06", name: "大雪警報", severity: "警報", rank: 2 },
  "07": { code: "07", name: "波浪警報", severity: "警報", rank: 2 },
  "08": { code: "08", name: "高潮警報", severity: "警報", rank: 2 },
  "09": { code: "09", name: "土砂災害警報", severity: "警報", rank: 2 },

  // 注意報 (Level 2)
  "10": { code: "10", name: "大雨注意報", severity: "注意報", rank: 1 },
  "12": { code: "12", name: "大雪注意報", severity: "注意報", rank: 1 },
  "13": { code: "13", name: "風雪注意報", severity: "注意報", rank: 1 },
  "14": { code: "14", name: "雷注意報", severity: "注意報", rank: 1 },
  "15": { code: "15", name: "強風注意報", severity: "注意報", rank: 1 },
  "16": { code: "16", name: "波浪注意報", severity: "注意報", rank: 1 },
  "17": { code: "17", name: "融雪注意報", severity: "注意報", rank: 1 },
  "18": { code: "18", name: "洪水注意報", severity: "注意報", rank: 1 },
  "19": { code: "19", name: "高潮注意報", severity: "注意報", rank: 1 },
  "20": { code: "20", name: "濃霧注意報", severity: "注意報", rank: 1 },
  "21": { code: "21", name: "乾燥注意報", severity: "注意報", rank: 1 },
  "22": { code: "22", name: "なだれ注意報", severity: "注意報", rank: 1 },
  "23": { code: "23", name: "低温注意報", severity: "注意報", rank: 1 },
  "24": { code: "24", name: "霜注意報", severity: "注意報", rank: 1 },
  "25": { code: "25", name: "着氷注意報", severity: "注意報", rank: 1 },
  "26": { code: "26", name: "着雪注意報", severity: "注意報", rank: 1 },
  "27": { code: "27", name: "その他の注意報", severity: "注意報", rank: 1 },
  "29": { code: "29", name: "土砂災害注意報", severity: "注意報", rank: 1 },
};

export function decodeWarningCode(code: string): WarningCodeInfo {
  const normalized = code.padStart(2, "0");
  return (
    WARNING_CODES[normalized] ?? {
      code: normalized,
      name: `警報・注意報(${normalized})`,
      severity: "注意報",
      rank: 1,
    }
  );
}

const INACTIVE_WARNING_STATUSES = new Set([
  "",
  "解除",
  "発表警報・注意報はなし",
  "発表なし",
]);

export function isActiveWarningStatus(status?: string): boolean {
  if (!status) return false;
  const trimmed = status.trim();
  if (INACTIVE_WARNING_STATUSES.has(trimmed)) return false;
  if (trimmed.includes("解除") && !trimmed.includes("から")) return false;
  return true;
}

const SEISMIC_SCALE_VALUES: Record<string, number> = {
  "1": 1,
  "2": 2,
  "3": 3,
  "4": 4,
  "5-": 5,
  "5弱": 5,
  "5+": 5.5,
  "5強": 5.5,
  "6-": 6,
  "6弱": 6,
  "6+": 6.5,
  "6強": 6.5,
  "7": 7,
};

export function parseSeismicScale(maxi: string | undefined): number {
  if (!maxi) return 0;
  const trimmed = maxi.trim();
  return Object.prototype.hasOwnProperty.call(SEISMIC_SCALE_VALUES, trimmed)
    ? SEISMIC_SCALE_VALUES[trimmed]!
    : 0;
}

export function parseMinScale(value: unknown): number {
  if (value === undefined || value === null || value === "") return 0;
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value < 1) return 0;
    if (value >= 7) return 7;
    if (value === 5.5 || value === 6.5) return value;
    return Math.trunc(value);
  }
  if (typeof value !== "string") return 0;

  const normalized = value
    .trim()
    .replace(/[０-９＋－．]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/\u2212/g, "-")
    .replace(/^震度\s*/, "")
    .trim();
  if (!normalized) return 0;

  if (Object.prototype.hasOwnProperty.call(SEISMIC_SCALE_VALUES, normalized)) {
    return SEISMIC_SCALE_VALUES[normalized]!;
  }

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed < 1) return 0;
  if (parsed >= 7) return 7;
  if (parsed === 5.5 || parsed === 6.5) return parsed;
  return Math.trunc(parsed);
}

export function formatMinScaleLabel(minScale: number): string {
  if (minScale === 5) return "5弱";
  if (minScale === 5.5) return "5強";
  if (minScale === 6) return "6弱";
  if (minScale === 6.5) return "6強";
  return String(minScale);
}

export function formatSeismicScale(maxi: string | undefined): string {
  if (!maxi) return "-";
  const t = maxi.trim();
  if (t === "5-") return "5弱";
  if (t === "5+") return "5強";
  if (t === "6-") return "6弱";
  if (t === "6+") return "6強";
  return t || "-";
}

export function meetsMinScale(maxi: string | undefined, minScale: number): boolean {
  if (!minScale || minScale <= 0) return true;
  return parseSeismicScale(maxi) >= minScale;
}
