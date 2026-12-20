# tenki (`tenki.2-38.com`)

気象庁（JMA）公式 JSON API の **天気予報・週間予報・天気概況・警報注意報・地震情報** を、AI エージェント向けに超軽量 Markdown / JSON ＆ **SEP-2640 (`Skills over MCP`)** 準拠の読み取り専用 Streamable HTTP MCP サーバーとして配信する Cloudflare Workers + Hono サービスです。

- **Web / Docs**: https://tenki.2-38.com
- **MCP Endpoint**: `https://tenki.2-38.com/mcp`（認証不要・Read-Only・Streamable HTTP）
- **Discovery**: `https://tenki.2-38.com/.well-known/mcp.json`
- **Skill (SEP-2640 / Agent Skills)**: `https://tenki.2-38.com/skill.md` (`skill://tenki-mcp/SKILL.md`)

---

## AIエージェントにそのまま貼る導入プロンプト

Claude Code / Codex / Gemini CLI / Orca などのチャット欄にそのまま貼り付けて導入できます。

```text
日本の天気・警報注意報・地震情報を気象庁公式APIから取得できるよう、Streamable HTTP MCP サーバー https://tenki.2-38.com/mcp（名前: tenki、認証不要・読み取り専用）を登録し、スキル https://tenki.2-38.com/skill.md（または npx skills add kandotrun/tenki）も参照できるようにしてください。登録後、東京の天気予報を get_forecast で取得して動作確認してください。
```

---

## MCP クライアント設定

### Claude Code

```bash
claude mcp add --transport http tenki https://tenki.2-38.com/mcp
```

### Codex CLI

```bash
codex mcp add tenki --url https://tenki.2-38.com/mcp
```

### Gemini CLI

```bash
gemini mcp add --transport http tenki https://tenki.2-38.com/mcp
```

### Orca / 汎用 MCP JSON 設定

```json
{
  "mcpServers": {
    "tenki": {
      "type": "http",
      "url": "https://tenki.2-38.com/mcp"
    }
  }
}
```

### 提供ツール（全5種・読み取り専用・コンパクト Markdown 出力）

| ツール名 | 引数 | 内容 |
| --- | --- | --- |
| `get_forecast` | `area`, `days?: "short" \| "weekly" \| "all"` | 気象庁の3日間予報（天気・気温・6時間降水確率・風）＋週間予報。対象細分区域に自動絞り込み |
| `get_warnings` | `area` | 発表中・継続中の特別警報・危険警報・警報・注意報（「解除」を自動除外） |
| `get_overview` | `area` | 気象台発表の天気概況（気圧配置・解説文） |
| `get_earthquakes` | `limit?: 1..20`, `min_scale?: 1..7` | 最新の日本国内地震情報（同一地震 `eid` の重複除去・下限震度フィルタ対応） |
| `list_areas` | `query?`, `limit?: 1..30` | 都道府県・市区町村・ローマ字から気象庁地域コードを検索 |

---

## Skills over MCP（SEP-2640）＆ Agent Skills

本サーバーは公式 **SEP-2640 (`io.modelcontextprotocol/skills`)** に対応しています。

- `initialize` の `capabilities.extensions["io.modelcontextprotocol/skills"]` で対応を宣言
- `server/discover` / `skills/list` / `skills/get` / `resources/list` / `resources/read` により、SHA-256 ダイジェスト付きスキル `skill://tenki-mcp/SKILL.md` を配信
- HTTP からも `GET https://tenki.2-38.com/skill.md`（または `/SKILL.md`）でそのまま取得可能
- Agent Skills CLI からもインストール可能:

```bash
npx skills add kandotrun/tenki
```

---

## REST API 例

全エンドポイントは CORS 全開放・認証不要です。既定で JSON、`?format=md` または `Accept: text/markdown` でコンパクト Markdown を返します。

```bash
# 天気予報（都道府県・市区町村・ローマ字・気象庁コード対応）
curl "https://tenki.2-38.com/v1/forecast?area=東京&format=md"
curl "https://tenki.2-38.com/v1/forecast?area=広島市西区&days=short"
curl "https://tenki.2-38.com/v1/forecast?code=130000"

# 天気概況
curl "https://tenki.2-38.com/v1/overview?area=大阪&format=md"

# 発表中の警報・注意報
curl "https://tenki.2-38.com/v1/warnings?area=台東区&format=md"

# 最新の地震情報（震度3以上・最大10件）
curl "https://tenki.2-38.com/v1/earthquakes?limit=10&minScale=3&format=md"

# 地域コード検索（q 省略で全予報区一覧）
curl "https://tenki.2-38.com/v1/areas?q=広島"

# ヘルスチェック
curl "https://tenki.2-38.com/health"
```

---

## 開発・テスト

```bash
npm ci
npm run typecheck
npm test
npm run dev
```

---

## Feedback / 要望・不具合報告

不具合報告や機能要望は、人間・AI エージェントのどちらからでも統一窓口へ送れます（個人情報や API キーなどの秘密情報は含めないでください）。

- 仕様・Web 案内: https://kan.2-38.com/feedback
- AI エージェント向けスキル: https://kan.2-38.com/SKILL.md
- 公開 MCP: `https://kan.2-38.com/mcp`（`get_feedback_challenge` → `submit_feedback`、`project: "kandotrun/tenki"`）

## 出典・ライセンス

- データ出典: **気象庁（Japan Meteorological Agency）** 公式防災情報 JSON API（`https://www.jma.go.jp/bosai/`）
- 本サービスは気象庁公式データをキャッシュ・整形して配信する非公式ラッパーです。最新の防災情報・避難情報は気象庁および自治体の公式発表もあわせてご確認ください。
- License: MIT
