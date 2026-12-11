import {
  FetchLike,
  JMA_URLS,
  JmaAreaMaster,
  JmaForecastResponse,
  JmaOverviewResponse,
  JmaQuakeListItem,
  JmaWarningResponse,
} from "../src/jma.js";

export const AREA_MASTER_FIXTURE: JmaAreaMaster = {
  centers: {
    "010100": { name: "北海道地方", enName: "Hokkaido", children: ["014030", "014100", "016000"] },
    "010300": { name: "関東甲信地方", enName: "Kanto Koshin", children: ["130000", "140000"] },
    "010600": { name: "中国地方", enName: "Chugoku", children: ["340000"] },
  },
  offices: {
    "014030": { name: "十勝地方", enName: "Tokachi", parent: "010100", children: ["014030"] },
    "014100": { name: "釧路・根室地方", enName: "Kushiro Nemuro", parent: "010100", children: ["014010", "014020"] },
    "016000": { name: "石狩・空知・後志地方", enName: "Ishikari Sorachi Shiribeshi", parent: "010100", children: ["016010", "016020", "016030"] },
    "040000": { name: "宮城県", enName: "Miyagi", parent: "010200", children: ["040010", "040020"] },
    "130000": { name: "東京都", enName: "Tokyo", parent: "010300", children: ["130010", "130020", "130030", "130040"] },
    "140000": { name: "神奈川県", enName: "Kanagawa", parent: "010300", children: ["140010", "140020"] },
    "230000": { name: "愛知県", enName: "Aichi", parent: "010400", children: ["230010", "230020"] },
    "260000": { name: "京都府", enName: "Kyoto", parent: "010500", children: ["260010", "260020"] },
    "270000": { name: "大阪府", enName: "Osaka", parent: "010500", children: ["270000"] },
    "280000": { name: "兵庫県", enName: "Hyogo", parent: "010500", children: ["280010", "280020"] },
    "340000": { name: "広島県", enName: "Hiroshima", parent: "010600", children: ["340010", "340020"] },
    "400000": { name: "福岡県", enName: "Fukuoka", parent: "010900", children: ["400010", "400020"] },
    "460040": { name: "奄美地方", enName: "Amami", parent: "011000", children: ["460040"] },
    "460100": { name: "鹿児島県（奄美地方除く）", enName: "Kagoshima (Excluding Amami)", parent: "011000", children: ["460010", "460020", "460030"] },
    "471000": { name: "沖縄本島地方", enName: "Okinawa Main Island", parent: "011100", children: ["471010", "471020", "471030"] },
    "474000": { name: "八重山地方", enName: "Yaeyama", parent: "011100", children: ["474010", "474020"] },
  },
  class10s: {
    "014010": { name: "根室地方", parent: "014100", children: ["014011"] },
    "014020": { name: "釧路地方", parent: "014100", children: ["014021"] },
    "014030": { name: "十勝地方", parent: "014030", children: ["014031"] },
    "016010": { name: "石狩地方", parent: "016000", children: ["016012"] },
    "016020": { name: "空知地方", parent: "016000", children: [] },
    "016030": { name: "後志地方", parent: "016000", children: [] },
    "040010": { name: "東部", parent: "040000", children: ["040011"] },
    "040020": { name: "西部", parent: "040000", children: ["040021"] },
    "130010": { name: "東京地方", parent: "130000", children: ["130011", "130012"] },
    "130020": { name: "伊豆諸島北部", parent: "130000", children: [] },
    "130030": { name: "伊豆諸島南部", parent: "130000", children: [] },
    "130040": { name: "小笠原諸島", parent: "130000", children: [] },
    "140010": { name: "東部", parent: "140000", children: ["140011"] },
    "140020": { name: "西部", parent: "140000", children: [] },
    "230010": { name: "西部", parent: "230000", children: ["230011"] },
    "230020": { name: "東部", parent: "230000", children: [] },
    "260010": { name: "南部", parent: "260000", children: ["260011"] },
    "260020": { name: "北部", parent: "260000", children: [] },
    "270000": { name: "大阪府", parent: "270000", children: ["270001"] },
    "280010": { name: "南部", parent: "280000", children: ["280011"] },
    "280020": { name: "北部", parent: "280000", children: [] },
    "340010": { name: "南部", parent: "340000", children: ["340011", "340012"] },
    "340020": { name: "北部", parent: "340000", children: ["340021"] },
    "400010": { name: "福岡地方", parent: "400000", children: ["400010"] },
    "400020": { name: "北九州地方", parent: "400000", children: [] },
    "460010": { name: "薩摩地方", parent: "460100", children: ["460011"] },
    "460020": { name: "大隅地方", parent: "460100", children: [] },
    "460030": { name: "種子島・屋久島地方", parent: "460100", children: [] },
    "460040": { name: "奄美地方", parent: "460040", children: ["460041"] },
    "471010": { name: "本島中南部", parent: "471000", children: ["471011"] },
    "471020": { name: "本島北部", parent: "471000", children: [] },
    "471030": { name: "久米島", parent: "471000", children: [] },
    "474010": { name: "石垣島地方", parent: "474000", children: ["474011"] },
    "474020": { name: "与那国島地方", parent: "474000", children: [] },
  },
  class15s: {
    "014031": { name: "十勝中部", parent: "014030", children: ["0120700"] },
    "016012": { name: "石狩中部", parent: "016010", children: ["0110000"] },
    "040011": { name: "仙台地域", parent: "040010", children: ["0410001", "0410002"] },
    "130011": { name: "23区西部", parent: "130010", children: ["1311300"] },
    "130012": { name: "23区東部", parent: "130010", children: ["1310600"] },
    "140011": { name: "横浜・川崎", parent: "140010", children: ["1410011", "1410012"] },
    "230011": { name: "尾張西部", parent: "230010", children: ["2310000"] },
    "260011": { name: "京都・亀岡", parent: "260010", children: ["2610000"] },
    "270001": { name: "大阪市", parent: "270000", children: ["2710000"] },
    "280011": { name: "阪神", parent: "280010", children: ["2810100", "2810200"] },
    "340011": { name: "広島・呉", parent: "340010", children: ["3410100", "3410400"] },
    "340012": { name: "備後南部", parent: "340010", children: ["3420700"] },
    "340021": { name: "備北", parent: "340020", children: ["3421000"] },
    "400010": { name: "福岡地方", parent: "400010", children: ["4013000"] },
    "460011": { name: "鹿児島・日置", parent: "460010", children: ["4620100"] },
    "460041": { name: "奄美北部", parent: "460040", children: ["4622200"] },
    "471011": { name: "本島南部", parent: "471010", children: ["4720100"] },
    "474011": { name: "石垣島地方", parent: "474010", children: ["4720700"] },
  },
  class20s: {
    "0110000": { name: "札幌市", enName: "Sapporo City", kana: "さっぽろし", parent: "016012" },
    "0120700": { name: "帯広市", enName: "Obihiro City", kana: "おびひろし", parent: "014031" },
    "0410001": { name: "仙台市東部", kana: "せんだいしとうぶ", parent: "040011" },
    "0410002": { name: "仙台市西部", kana: "せんだいしせいぶ", parent: "040011" },
    "1310600": { name: "台東区", enName: "Taito City", kana: "たいとうく", parent: "130012" },
    "1311300": { name: "渋谷区", enName: "Shibuya City", kana: "しぶやく", parent: "130011" },
    "1410011": { name: "横浜市北部", kana: "よこはましほくぶ", parent: "140011" },
    "1410012": { name: "横浜市南部", kana: "よこはましなんぶ", parent: "140011" },
    "2310000": { name: "名古屋市", enName: "Nagoya City", kana: "なごやし", parent: "230011" },
    "2610000": { name: "京都市", enName: "Kyoto City", kana: "きょうとし", parent: "260011" },
    "2710000": { name: "大阪市", enName: "Osaka City", kana: "おおさかし", parent: "270001" },
    "2810100": { name: "神戸市東灘区", kana: "こうべしひがしなだく", parent: "280011" },
    "2810200": { name: "神戸市灘区", kana: "こうべしなだく", parent: "280011" },
    "3410100": { name: "広島市中区", kana: "ひろしましなかく", parent: "340011" },
    "3410400": { name: "広島市西区", kana: "ひろしましにしく", parent: "340011" },
    "3420700": { name: "福山市", kana: "ふくやまし", parent: "340012" },
    "3421000": { name: "庄原市", kana: "しょうばらし", parent: "340021" },
    "4013000": { name: "福岡市", enName: "Fukuoka City", kana: "ふくおかし", parent: "400010" },
    "4620100": { name: "鹿児島市", kana: "かごしまし", parent: "460011" },
    "4622200": { name: "奄美市", kana: "あまみし", parent: "460041" },
    "4720100": { name: "那覇市", enName: "Naha City", kana: "なはし", parent: "471011" },
    "4720700": { name: "石垣市", kana: "いしがきし", parent: "474011" },
  },
};

export const FORECAST_130000_FIXTURE: JmaForecastResponse = [
  {
    publishingOffice: "気象庁",
    reportDatetime: "2026-12-11T11:00:00+09:00",
    timeSeries: [
      {
        timeDefines: [
          "2026-12-11T11:00:00+09:00",
          "2026-12-12T00:00:00+09:00",
          "2026-12-13T00:00:00+09:00",
        ],
        areas: [
          {
            area: { name: "東京地方", code: "130010" },
            weatherCodes: ["201", "100", "212"],
            weathers: ["くもり　時々　晴れ", "晴れ", "くもり　後　一時　雨"],
            winds: ["北の風", "北の風　後　南東の風", "北東の風"],
            waves: ["０．５メートル", "０．５メートル", "０．５メートル"],
          },
          {
            area: { name: "伊豆諸島北部", code: "130020" },
            weatherCodes: ["202", "101", "300"],
            weathers: ["くもり　一時　雨", "晴れ　時々　くもり", "雨"],
            winds: ["西の風　やや強く", "北東の風", "東の風"],
          },
          {
            area: { name: "伊豆諸島南部", code: "130030" },
            weatherCodes: ["300", "201", "300"],
            weathers: ["雨", "くもり　時々　晴れ", "雨"],
            winds: ["西の風　強く", "北東の風", "東の風"],
          },
          {
            area: { name: "小笠原諸島", code: "130040" },
            weatherCodes: ["101", "101", "200"],
            weathers: ["晴れ　時々　くもり", "晴れ　時々　くもり", "くもり"],
            winds: ["南東の風", "東の風", "東の風"],
          },
        ],
      },
      {
        timeDefines: [
          "2026-12-11T12:00:00+09:00",
          "2026-12-11T18:00:00+09:00",
          "2026-12-12T00:00:00+09:00",
          "2026-12-12T06:00:00+09:00",
          "2026-12-12T12:00:00+09:00",
          "2026-12-12T18:00:00+09:00",
        ],
        areas: [
          { area: { name: "東京地方", code: "130010" }, pops: ["10", "10", "0", "0", "0", "10"] },
          { area: { name: "伊豆諸島北部", code: "130020" }, pops: ["60", "40", "20", "10", "10", "20"] },
          { area: { name: "伊豆諸島南部", code: "130030" }, pops: ["80", "50", "30", "20", "20", "30"] },
          { area: { name: "小笠原諸島", code: "130040" }, pops: ["20", "20", "10", "10", "10", "20"] },
        ],
      },
      {
        timeDefines: [
          "2026-12-11T09:00:00+09:00",
          "2026-12-11T00:00:00+09:00",
          "2026-12-12T00:00:00+09:00",
          "2026-12-12T09:00:00+09:00",
        ],
        areas: [
          { area: { name: "東京", code: "44132" }, temps: ["13", "13", "5", "12"] },
          { area: { name: "大島", code: "44172" }, temps: ["15", "15", "8", "13"] },
          { area: { name: "八丈島", code: "44263" }, temps: ["20", "20", "13", "19"] },
          { area: { name: "父島", code: "44301" }, temps: ["25", "25", "21", "26"] },
        ],
      },
    ],
  },
  {
    publishingOffice: "気象庁",
    reportDatetime: "2026-12-11T11:00:00+09:00",
    timeSeries: [
      {
        timeDefines: [
          "2026-12-12T00:00:00+09:00",
          "2026-12-13T00:00:00+09:00",
          "2026-12-14T00:00:00+09:00",
          "2026-12-15T00:00:00+09:00",
          "2026-12-16T00:00:00+09:00",
          "2026-12-17T00:00:00+09:00",
          "2026-12-18T00:00:00+09:00",
        ],
        areas: [
          {
            area: { name: "東京地方", code: "130010" },
            weatherCodes: ["100", "212", "201", "100", "101", "201", "427"],
            pops: ["", "60", "30", "10", "20", "30", "40"],
            reliabilities: ["", "", "B", "A", "A", "B", "C"],
          },
          {
            area: { name: "伊豆諸島北部", code: "130020" },
            weatherCodes: ["101", "300", "201", "101", "200", "201", "202"],
            pops: ["", "80", "40", "20", "30", "30", "50"],
            reliabilities: ["", "", "B", "A", "B", "B", "C"],
          },
          {
            area: { name: "伊豆諸島南部", code: "130030" },
            weatherCodes: ["201", "300", "201", "101", "200", "201", "202"],
            pops: ["", "80", "40", "20", "30", "30", "50"],
            reliabilities: ["", "", "B", "A", "B", "B", "C"],
          },
          {
            area: { name: "小笠原諸島", code: "130040" },
            weatherCodes: ["101", "200", "101", "101", "101", "200", "202"],
            pops: ["", "40", "20", "20", "20", "30", "50"],
            reliabilities: ["", "", "A", "A", "A", "B", "C"],
          },
        ],
      },
      {
        timeDefines: [
          "2026-12-12T00:00:00+09:00",
          "2026-12-13T00:00:00+09:00",
          "2026-12-14T00:00:00+09:00",
          "2026-12-15T00:00:00+09:00",
          "2026-12-16T00:00:00+09:00",
          "2026-12-17T00:00:00+09:00",
          "2026-12-18T00:00:00+09:00",
        ],
        areas: [
          {
            area: { name: "東京", code: "44132" },
            tempsMin: ["", "5", "6", "3", "3", "4", "6"],
            tempsMax: ["", "12", "11", "10", "11", "12", "13"],
          },
          {
            area: { name: "大島", code: "44172" },
            tempsMin: ["", "9", "8", "6", "5", "7", "11"],
            tempsMax: ["", "13", "11", "10", "12", "16", "17"],
          },
          {
            area: { name: "八丈島", code: "44263" },
            tempsMin: ["", "13", "13", "10", "10", "12", "14"],
            tempsMax: ["", "20", "19", "14", "17", "19", "19"],
          },
          {
            area: { name: "父島", code: "44301" },
            tempsMin: ["", "22", "23", "21", "20", "20", "21"],
            tempsMax: ["", "26", "26", "25", "24", "25", "26"],
          },
        ],
      },
    ],
  },
];

export const FORECAST_340000_FIXTURE: JmaForecastResponse = [
  {
    publishingOffice: "広島地方気象台",
    reportDatetime: "2026-12-11T11:00:00+09:00",
    timeSeries: [
      {
        timeDefines: [
          "2026-12-11T11:00:00+09:00",
          "2026-12-12T00:00:00+09:00",
          "2026-12-13T00:00:00+09:00",
        ],
        areas: [
          {
            area: { name: "南部", code: "340010" },
            weatherCodes: ["101", "101", "212"],
            weathers: ["晴れ　時々　くもり", "晴れ　昼過ぎ　まで　時々　くもり", "くもり　後　一時　雨"],
            winds: ["西の風　後　北西の風", "北の風", "東の風　後　北東の風"],
          },
          {
            area: { name: "北部", code: "340020" },
            weatherCodes: ["200", "211", "212"],
            weathers: ["くもり　所により　雨", "くもり　夕方　から　晴れ", "くもり　後　一時　雨"],
            winds: ["西の風", "北西の風", "東の風"],
          },
        ],
      },
      {
        timeDefines: [
          "2026-12-11T12:00:00+09:00",
          "2026-12-11T18:00:00+09:00",
          "2026-12-12T00:00:00+09:00",
          "2026-12-12T06:00:00+09:00",
          "2026-12-12T12:00:00+09:00",
          "2026-12-12T18:00:00+09:00",
        ],
        areas: [
          { area: { name: "南部", code: "340010" }, pops: ["10", "10", "0", "0", "0", "0"] },
          { area: { name: "北部", code: "340020" }, pops: ["20", "20", "10", "10", "10", "10"] },
        ],
      },
      {
        timeDefines: [
          "2026-12-11T09:00:00+09:00",
          "2026-12-11T00:00:00+09:00",
          "2026-12-12T00:00:00+09:00",
          "2026-12-12T09:00:00+09:00",
        ],
        areas: [
          { area: { name: "広島", code: "67437" }, temps: ["17", "17", "9", "17"] },
          { area: { name: "呉", code: "67511" }, temps: ["17", "17", "9", "17"] },
          { area: { name: "福山", code: "67401" }, temps: ["18", "18", "6", "17"] },
          { area: { name: "庄原", code: "67116" }, temps: ["15", "15", "4", "13"] },
        ],
      },
    ],
  },
  {
    publishingOffice: "広島地方気象台",
    reportDatetime: "2026-12-11T11:00:00+09:00",
    timeSeries: [
      {
        timeDefines: ["2026-12-12T00:00:00+09:00", "2026-12-13T00:00:00+09:00"],
        areas: [
          { area: { name: "南部", code: "340010" }, weatherCodes: ["101", "212"], pops: ["", "60"], reliabilities: ["", "A"] },
          { area: { name: "北部", code: "340020" }, weatherCodes: ["211", "212"], pops: ["", "70"], reliabilities: ["", "B"] },
        ],
      },
      {
        timeDefines: ["2026-12-12T00:00:00+09:00", "2026-12-13T00:00:00+09:00"],
        areas: [
          { area: { name: "広島", code: "67437" }, tempsMin: ["", "8"], tempsMax: ["", "15"] },
          { area: { name: "庄原", code: "67116" }, tempsMin: ["", "3"], tempsMax: ["", "11"] },
        ],
      },
    ],
  },
];

export const FORECAST_460100_FIXTURE: JmaForecastResponse = [
  {
    publishingOffice: "鹿児島地方気象台",
    reportDatetime: "2026-12-11T11:00:00+09:00",
    timeSeries: [
      {
        timeDefines: ["2026-12-11T11:00:00+09:00", "2026-12-12T00:00:00+09:00"],
        areas: [
          { area: { name: "薩摩地方", code: "460010" }, weatherCodes: ["100", "101"], weathers: ["晴れ", "晴れ　時々　くもり"] },
          { area: { name: "奄美地方", code: "460040" }, weatherCodes: ["202", "200"], weathers: ["くもり　一時　雨", "くもり"] },
        ],
      },
      {
        timeDefines: ["2026-12-11T12:00:00+09:00"],
        areas: [
          { area: { name: "薩摩地方", code: "460010" }, pops: ["10"] },
          { area: { name: "奄美地方", code: "460040" }, pops: ["60"] },
        ],
      },
      {
        timeDefines: ["2026-12-11T09:00:00+09:00"],
        areas: [
          { area: { name: "鹿児島", code: "88317" }, temps: ["19"] },
          { area: { name: "名瀬", code: "88837" }, temps: ["22"] },
        ],
      },
    ],
  },
  {
    publishingOffice: "鹿児島地方気象台",
    reportDatetime: "2026-12-11T11:00:00+09:00",
    timeSeries: [
      {
        timeDefines: ["2026-12-12T00:00:00+09:00"],
        areas: [
          { area: { name: "鹿児島県（奄美地方除く）", code: "460100" }, weatherCodes: ["101"], pops: ["20"] },
          { area: { name: "奄美地方", code: "460040" }, weatherCodes: ["200"], pops: ["40"] },
        ],
      },
      {
        timeDefines: ["2026-12-12T00:00:00+09:00"],
        areas: [
          { area: { name: "鹿児島", code: "88317" }, tempsMin: ["10"], tempsMax: ["19"] },
          { area: { name: "名瀬", code: "88837" }, tempsMin: ["16"], tempsMax: ["22"] },
        ],
      },
    ],
  },
];

export const OVERVIEW_130000_FIXTURE: JmaOverviewResponse = {
  publishingOffice: "気象庁",
  reportDatetime: "2026-12-11T10:38:00+09:00",
  targetArea: "東京都",
  headlineText: "",
  text: "　日本の東に低気圧があって東北東へ進んでいます。\n\n　東京地方は、曇りや晴れとなっています。\n\n　１２日は、高気圧に覆われて晴れる見込みです。",
};

export const WARNING_130000_FIXTURE: JmaWarningResponse = {
  reportDatetime: "2026-12-11T10:16:00+09:00",
  publishingOffice: "気象庁",
  headlineText: "伊豆諸島南部では強風や高波に注意してください。",
  areaTypes: [
    {
      areas: [
        { code: "130010", warnings: [{ status: "発表警報・注意報はなし" }] },
        {
          code: "130020",
          warnings: [
            { code: "14", status: "継続" },
            { code: "20", status: "解除" },
          ],
        },
        {
          code: "130030",
          warnings: [
            { code: "15", status: "発表" },
            { code: "16", status: "継続" },
          ],
        },
        { code: "130040", warnings: [{ status: "発表警報・注意報はなし" }] },
      ],
    },
    {
      areas: [
        {
          code: "1310600",
          warnings: [
            { code: "33", status: "発表" },
            { code: "43", status: "継続" },
            { code: "03", status: "継続" },
            { code: "14", status: "発表" },
            { code: "21", status: "解除" },
          ],
        },
        {
          code: "1311300",
          warnings: [
            { code: "14", status: "解除" },
            { status: "発表警報・注意報はなし" },
          ],
        },
      ],
    },
  ],
};

export const QUAKE_LIST_FIXTURE: JmaQuakeListItem[] = [
  {
    ctt: "20261211151644",
    eid: "20261211151403",
    rdt: "2026-12-11T15:16:00+09:00",
    ttl: "震源・震度情報",
    at: "2026-12-11T15:14:00+09:00",
    anm: "熊本県天草・芦北地方",
    mag: "2.4",
    maxi: "1",
  },
  {
    ctt: "20261207170000",
    eid: "20261207170000",
    rdt: "2026-12-07T17:00:00+09:00",
    ttl: "南海トラフ地震関連解説情報",
    at: "2026-12-07T17:00:00+09:00",
    anm: "",
    mag: "",
    maxi: "",
  },
  // Duplicate event ID: 3 reports for the same earthquake (20261203130150)
  {
    ctt: "20261203130551",
    eid: "20261203130150",
    rdt: "2026-12-03T13:05:00+09:00",
    ttl: "震源・震度情報",
    at: "2026-12-03T13:01:00+09:00",
    anm: "熊本県熊本地方",
    mag: "4.5",
    maxi: "4",
  },
  {
    ctt: "20261203130442",
    eid: "20261203130150",
    rdt: "2026-12-03T13:04:00+09:00",
    ttl: "震源に関する情報",
    at: "2026-12-03T13:01:00+09:00",
    anm: "熊本県熊本地方",
    mag: "4.5",
    maxi: "",
  },
  {
    ctt: "20261203130323",
    eid: "20261203130150",
    rdt: "2026-12-03T13:03:00+09:00",
    ttl: "震度速報",
    at: "2026-12-03T13:01:00+09:00",
    anm: "",
    mag: "",
    maxi: "4",
  },
  // Partial reports that need merging across eid (震源に関する情報 + 震度速報)
  {
    ctt: "20261202100400",
    eid: "20261202100100",
    ttl: "震源に関する情報",
    at: "2026-12-02T10:01:00+09:00",
    anm: "岩手県沖",
    mag: "5.8",
    maxi: "",
  },
  {
    ctt: "20261202100200",
    eid: "20261202100100",
    ttl: "震度速報",
    at: "2026-12-02T10:01:00+09:00",
    anm: "",
    mag: "",
    maxi: "5-",
  },
  {
    ctt: "20261201060504",
    eid: "20261201055948",
    ttl: "震源・震度情報",
    at: "2026-12-01T05:59:00+09:00",
    anm: "石川県能登地方",
    mag: "5.2",
    maxi: "5+",
  },
  {
    ctt: "20261130125435",
    eid: "20261130121430",
    ttl: "遠地地震に関する情報",
    at: "2026-11-30T12:08:00+09:00",
    anm: "アリューシャン列島",
    mag: "7.5",
    maxi: "",
  },
  {
    ctt: "20261129080500",
    eid: "20261129080100",
    ttl: "震源・震度情報",
    at: "2026-11-29T08:01:00+09:00",
    anm: "千葉県北西部",
    mag: "3.9",
    maxi: "3",
  },
];

export function createMockFetcher(): FetchLike {
  const routes: Record<string, unknown> = {
    [JMA_URLS.area]: AREA_MASTER_FIXTURE,
    [JMA_URLS.forecast("130000")]: FORECAST_130000_FIXTURE,
    [JMA_URLS.forecast("340000")]: FORECAST_340000_FIXTURE,
    [JMA_URLS.forecast("460100")]: FORECAST_460100_FIXTURE,
    [JMA_URLS.overview("130000")]: OVERVIEW_130000_FIXTURE,
    [JMA_URLS.warning("130000")]: WARNING_130000_FIXTURE,
    [JMA_URLS.quakeList]: QUAKE_LIST_FIXTURE,
  };

  return (async (input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    if (url in routes) {
      return new Response(JSON.stringify(routes[url]), {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      });
    }
    return new Response("Not Found", { status: 404 });
  }) as FetchLike;
}
