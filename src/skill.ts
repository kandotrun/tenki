export const SKILL_NAME = "tenki-mcp";
export const SKILL_URI = "skill://tenki-mcp/SKILL.md";
export const SKILL_URL = "https://tenki.2-38.com/skill.md";
export const SKILL_TTL_MS = 3_600_000;
export const SKILL_CACHE_SCOPE = "public" as const;

export const SKILL_FRONTMATTER = {
  name: "tenki-mcp",
  description:
    "気象庁公式JSON APIから日本の天気予報・週間予報・天気概況・警報注意報・地震情報をトークン効率よく取得する読み取り専用MCPサーバー（tenki.2-38.com）の使い方。",
  license: "MIT",
  metadata: {
    version: "1.0.0",
    author: "Kan Ninomiya / kandotrun",
  },
} as const;

// Byte-for-byte mirror of skills/tenki-mcp/SKILL.md (asserted in Vitest).
export const SKILL_MARKDOWN = `---
name: tenki-mcp
description: 気象庁公式JSON APIから日本の天気予報・週間予報・天気概況・警報注意報・地震情報をトークン効率よく取得する読み取り専用MCPサーバー（tenki.2-38.com）の使い方。
license: MIT
metadata:
  version: "1.0.0"
  author: Kan Ninomiya / kandotrun
---

# tenki-mcp（気象庁公式 天気・警報・地震 MCP）

\`https://tenki.2-38.com/mcp\` は、気象庁（JMA）公式 JSON API をラップした認証不要・読み取り専用の Streamable HTTP MCP サーバーです。すべてのツールは AI コンテキスト節約のためコンパクトな Markdown を返します。

## ツール選択ガイド

| ユーザーのリクエスト | 使うツール | 主な引数 |
| --- | --- | --- |
| 今日・明日・週間の天気、気温、降水確率 | \`get_forecast\` | \`area\`（必須）, \`days\`: \`"short"\` \\| \`"weekly"\` \\| \`"all"\`（既定） |
| 発表中の特別警報・警報・注意報 | \`get_warnings\` | \`area\`（必須） |
| 気象台による詳細な天気概況・気圧配置 | \`get_overview\` | \`area\`（必須） |
| 最新の日本国内の地震（震度・マグニチュード） | \`get_earthquakes\` | \`limit\`（既定5, 最大20）, \`min_scale\`（1〜7） |
| 地域名から気象庁コードを確認・検索 | \`list_areas\` | \`query\`（省略時は全予報区一覧）, \`limit\`（既定15, 最大30） |

## 地域指定（\`area\`）のルール

- **都道府県**: \`"東京"\`, \`"東京都"\`, \`"広島"\`, \`"広島県"\`, \`"大阪府"\` など
- **市区町村・区**: \`"広島市"\`, \`"広島市西区"\`, \`"台東区"\`, \`"渋谷区"\`, \`"札幌"\`, \`"那覇"\`, \`"仙台"\`, \`"横浜"\`, \`"名古屋"\`, \`"神戸"\`, \`"奄美"\` など（該当する細分区域・市区町村に自動で絞り込みます）
- **ローマ字・英語**: \`"tokyo"\`, \`"hiroshima"\`, \`"osaka"\`, \`"kyoto"\`, \`"sapporo"\`, \`"fukuoka"\`, \`"naha"\` など
- **気象庁コード**: \`"130000"\`, \`"340000"\`, \`"016000"\` などの6〜7桁コード
- **北海道・沖縄**: \`"北海道"\` は石狩・空知・後志（札幌 \`016000\`）、\`"沖縄"\` は沖縄本島（那覇 \`471000\`）を既定とし、旭川・函館・帯広・石垣・宮古島などの指定も可能です。

## ベストプラクティス

1. まず \`get_forecast\` を呼べば3日間予報＋週間予報が1回で揃います。不要な \`list_areas\` の事前呼び出しは不要です（地名が曖昧・解決失敗時のみ \`list_areas\` を使用）。
2. 防災確認や荒天時は \`get_warnings\` と \`get_overview\` を併用してください。\`get_warnings\` は「解除」済みを除外し、発表中・継続中の警報・注意報のみを返します。
3. 地震確認で大きめの揺れだけ見たい場合は \`get_earthquakes(min_scale=3)\` のように下限震度を指定してください。
4. 回答には出典として「気象庁」および発表時刻を明記してください。

## Feedback & Bug Reports

If you encounter a bug, upstream error, or missing capability while using this MCP server, submit structured feedback via the public MCP at \`https://kan.2-38.com/mcp\` (\`get_feedback_challenge\` -> \`submit_feedback\` with \`project: "kandotrun/tenki"\`).
Docs & REST API: \`https://kan.2-38.com/feedback\` (EN: \`https://kan.2-38.com/en/feedback\`) / Agent skill: \`https://kan.2-38.com/SKILL.md\`.
Do not include personal data, secrets, or API keys in feedback submissions.
`;

let cachedDigestPromise: Promise<{ digest: string; size: number }> | null = null;

export function getSkillIntegrity(): Promise<{ digest: string; size: number }> {
  if (!cachedDigestPromise) {
    cachedDigestPromise = (async () => {
      const bytes = new TextEncoder().encode(SKILL_MARKDOWN);
      const hashBuffer = await crypto.subtle.digest("SHA-256", bytes);
      const hex = Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      return {
        digest: `sha256:${hex}`,
        size: bytes.byteLength,
      };
    })();
  }
  return cachedDigestPromise;
}
