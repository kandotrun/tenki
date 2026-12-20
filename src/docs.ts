export const DOCS_HTML = `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>tenki.2-38.com — 気象庁公式 天気・警報・地震 API &amp; MCP (SEP-2640)</title>
<meta name="description" content="気象庁公式JSON APIをAI向けコンパクトMarkdown/JSONとSEP-2640対応Streamable HTTP MCPで配信する読み取り専用API" />
<style>
  :root {
    --bg: #ffffff;
    --surface: #f6f8fa;
    --border: #d8dee4;
    --text: #1f2328;
    --muted: #59636e;
    --accent: #0969da;
    --accent-soft: #ddf4ff;
    --code-bg: #f0f3f6;
    --ok: #1a7f37;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0d1117;
      --surface: #161b22;
      --border: #30363d;
      --text: #e6edf3;
      --muted: #8b949e;
      --accent: #58a6ff;
      --accent-soft: #13233a;
      --code-bg: #1c2128;
      --ok: #3fb950;
    }
  }
  :root[data-theme="dark"] {
    --bg: #0d1117;
    --surface: #161b22;
    --border: #30363d;
    --text: #e6edf3;
    --muted: #8b949e;
    --accent: #58a6ff;
    --accent-soft: #13233a;
    --code-bg: #1c2128;
    --ok: #3fb950;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--bg);
    color: var(--text);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Hiragino Sans", "Noto Sans JP", sans-serif;
    line-height: 1.65;
  }
  .wrap { max-width: 920px; margin: 0 auto; padding: 28px 20px 64px; }
  header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    border-bottom: 1px solid var(--border);
    padding-bottom: 20px;
    margin-bottom: 28px;
  }
  h1 { margin: 0 0 6px; font-size: 1.75rem; letter-spacing: -0.02em; }
  h2 { margin: 32px 0 12px; font-size: 1.25rem; border-bottom: 1px solid var(--border); padding-bottom: 6px; }
  h3 { margin: 18px 0 8px; font-size: 1rem; }
  p { margin: 0 0 12px; color: var(--text); }
  .muted { color: var(--muted); font-size: 0.92rem; }
  .badges { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
  .badge {
    display: inline-block;
    padding: 2px 10px;
    border-radius: 999px;
    font-size: 0.78rem;
    font-weight: 600;
    background: var(--accent-soft);
    color: var(--accent);
    border: 1px solid var(--border);
  }
  .theme-btn {
    background: var(--surface);
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 6px 12px;
    cursor: pointer;
    font-size: 0.85rem;
    white-space: nowrap;
  }
  .card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 16px;
    margin: 12px 0;
  }
  .code-wrap { position: relative; margin: 8px 0 14px; }
  pre {
    margin: 0;
    padding: 12px 72px 12px 14px;
    background: var(--code-bg);
    border: 1px solid var(--border);
    border-radius: 8px;
    overflow-x: auto;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.84rem;
    line-height: 1.5;
  }
  code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.88em;
    background: var(--code-bg);
    padding: 1px 5px;
    border-radius: 4px;
  }
  pre code { background: transparent; padding: 0; font-size: inherit; }
  .copy-btn {
    position: absolute;
    top: 8px;
    right: 8px;
    background: var(--surface);
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 4px 10px;
    font-size: 0.76rem;
    cursor: pointer;
  }
  .copy-btn.copied { color: var(--ok); border-color: var(--ok); }
  table { width: 100%; border-collapse: collapse; margin: 10px 0 16px; font-size: 0.9rem; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--border); vertical-align: top; }
  th { color: var(--muted); font-weight: 600; }
  a { color: var(--accent); text-decoration: none; }
  a:hover { text-decoration: underline; }
  footer {
    margin-top: 44px;
    padding-top: 16px;
    border-top: 1px solid var(--border);
    font-size: 0.85rem;
    color: var(--muted);
  }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <h1>tenki.2-38.com</h1>
      <p class="muted">気象庁公式 JSON API の天気予報・週間予報・天気概況・警報注意報・地震情報を、AI 向け超軽量 Markdown / JSON ＆ SEP-2640 対応 MCP で配信</p>
      <div class="badges">
        <span class="badge">認証不要 / Read-Only</span>
        <span class="badge">Streamable HTTP MCP</span>
        <span class="badge">SEP-2640 Skills over MCP</span>
        <span class="badge">Cloudflare Workers</span>
      </div>
    </div>
    <button class="theme-btn" id="themeBtn" type="button">テーマ切替</button>
  </header>

  <section>
    <h2>AIエージェントにそのまま貼る導入プロンプト</h2>
    <p class="muted">Claude Code / Codex / Gemini CLI / Orca などのチャット欄にそのまま貼り付けて導入できます。</p>
    <div class="code-wrap">
      <pre><code id="promptText">日本の天気・警報注意報・地震情報を気象庁公式APIから取得できるよう、Streamable HTTP MCP サーバー https://tenki.2-38.com/mcp（名前: tenki、認証不要・読み取り専用）を登録し、スキル https://tenki.2-38.com/skill.md（または npx skills add kandotrun/tenki）も参照できるようにしてください。登録後、東京の天気予報を get_forecast で取得して動作確認してください。</code></pre>
      <button class="copy-btn" data-copy="promptText" type="button">コピー</button>
    </div>
  </section>

  <section>
    <h2>MCP クライアント設定（ワンコマンド）</h2>
    <p class="muted">エンドポイント: <code>https://tenki.2-38.com/mcp</code>（Discovery: <a href="/.well-known/mcp.json"><code>/.well-known/mcp.json</code></a>）</p>

    <h3>Claude Code</h3>
    <div class="code-wrap">
      <pre><code id="cmdClaude">claude mcp add --transport http tenki https://tenki.2-38.com/mcp</code></pre>
      <button class="copy-btn" data-copy="cmdClaude" type="button">コピー</button>
    </div>

    <h3>Codex CLI</h3>
    <div class="code-wrap">
      <pre><code id="cmdCodex">codex mcp add tenki --url https://tenki.2-38.com/mcp</code></pre>
      <button class="copy-btn" data-copy="cmdCodex" type="button">コピー</button>
    </div>

    <h3>Gemini CLI</h3>
    <div class="code-wrap">
      <pre><code id="cmdGemini">gemini mcp add --transport http tenki https://tenki.2-38.com/mcp</code></pre>
      <button class="copy-btn" data-copy="cmdGemini" type="button">コピー</button>
    </div>

    <h3>Orca / 汎用 MCP JSON 設定</h3>
    <div class="code-wrap">
      <pre><code id="cmdOrca">{
  "mcpServers": {
    "tenki": {
      "type": "http",
      "url": "https://tenki.2-38.com/mcp"
    }
  }
}</code></pre>
      <button class="copy-btn" data-copy="cmdOrca" type="button">コピー</button>
    </div>

    <h3>提供ツール（全5種・読み取り専用・コンパクト Markdown 出力）</h3>
    <table>
      <thead><tr><th>ツール名</th><th>引数</th><th>内容</th></tr></thead>
      <tbody>
        <tr><td><code>get_forecast</code></td><td><code>area</code>, <code>days?</code></td><td>3日間予報（天気・気温・6時間降水確率・風）＋週間予報</td></tr>
        <tr><td><code>get_warnings</code></td><td><code>area</code></td><td>発表中・継続中の特別警報・危険警報・警報・注意報（「解除」除外）</td></tr>
        <tr><td><code>get_overview</code></td><td><code>area</code></td><td>気象台発表の天気概況（気圧配置・解説文）</td></tr>
        <tr><td><code>get_earthquakes</code></td><td><code>limit?</code>, <code>min_scale?</code></td><td>最新の日本国内地震情報（同一地震の重複除去・震度フィルタ対応）</td></tr>
        <tr><td><code>list_areas</code></td><td><code>query?</code>, <code>limit?</code></td><td>都道府県・市区町村・ローマ字から気象庁地域コードを検索</td></tr>
      </tbody>
    </table>
  </section>

  <section>
    <h2>Skills over MCP（SEP-2640）＆ Agent Skills</h2>
    <div class="card">
      <p>本サーバーは公式 <strong>SEP-2640 (<code>io.modelcontextprotocol/skills</code>)</strong> に準拠しています。<code>server/discover</code>・<code>skills/list</code>・<code>skills/get</code>・<code>resources/read</code> 経由で SHA-256 ダイジェスト付きスキル <code>skill://tenki-mcp/SKILL.md</code> を自動配信します。</p>
      <p>HTTP 直接取得: <a href="/skill.md"><code>GET /skill.md</code></a>（または <a href="/SKILL.md"><code>GET /SKILL.md</code></a>）</p>
      <div class="code-wrap">
        <pre><code id="cmdSkill">npx skills add kandotrun/tenki</code></pre>
        <button class="copy-btn" data-copy="cmdSkill" type="button">コピー</button>
      </div>
    </div>
  </section>

  <section>
    <h2>REST API（curl 例）</h2>
    <p class="muted">全エンドポイントは既定で JSON、<code>?format=md</code> または <code>Accept: text/markdown</code> でコンパクト Markdown を返します。CORS 全開放。</p>
    <div class="code-wrap">
      <pre><code id="cmdCurl"># 天気予報（東京・広島市西区・ローマ字・コード対応）
curl "https://tenki.2-38.com/v1/forecast?area=東京&amp;format=md"
curl "https://tenki.2-38.com/v1/forecast?area=広島市西区&amp;days=short"

# 天気概況・発表中の警報注意報
curl "https://tenki.2-38.com/v1/overview?area=大阪&amp;format=md"
curl "https://tenki.2-38.com/v1/warnings?area=台東区&amp;format=md"

# 最新の地震情報（震度3以上・最大10件）
curl "https://tenki.2-38.com/v1/earthquakes?limit=10&amp;minScale=3&amp;format=md"

# 地域コード検索（q 省略で全予報区一覧）
curl "https://tenki.2-38.com/v1/areas?q=広島"</code></pre>
      <button class="copy-btn" data-copy="cmdCurl" type="button">コピー</button>
    </div>
  </section>

  <footer>
    出典: <a href="https://www.jma.go.jp/bosai/" target="_blank" rel="noopener">気象庁（Japan Meteorological Agency）</a> 公式防災情報 JSON API ｜
    Source: <a href="https://github.com/kandotrun/tenki" target="_blank" rel="noopener">github.com/kandotrun/tenki</a> ｜
    <a href="/health">/health</a> ｜ <a href="/skill.md">/skill.md</a> ｜ <a href="/.well-known/mcp.json">/.well-known/mcp.json</a>
      <p>Feedback / 要望・不具合報告: <a href="https://kan.2-38.com/feedback" target="_blank" rel="noopener noreferrer">kan.2-38.com/feedback</a>（AI エージェントは <a href="https://kan.2-38.com/SKILL.md" target="_blank" rel="noopener noreferrer">SKILL.md</a> / <code>https://kan.2-38.com/mcp</code>）</p>
  </footer>
</div>
<script>
(function(){
  var btn = document.getElementById('themeBtn');
  var root = document.documentElement;
  btn.addEventListener('click', function(){
    var cur = root.getAttribute('data-theme');
    var dark = cur ? cur === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    root.setAttribute('data-theme', dark ? 'light' : 'dark');
  });
  document.querySelectorAll('.copy-btn').forEach(function(b){
    b.addEventListener('click', function(){
      var el = document.getElementById(b.getAttribute('data-copy'));
      if (!el) return;
      navigator.clipboard.writeText(el.textContent || '').then(function(){
        var orig = b.textContent;
        b.textContent = 'コピー済';
        b.classList.add('copied');
        setTimeout(function(){ b.textContent = orig; b.classList.remove('copied'); }, 1400);
      });
    });
  });
})();
</script>
</body>
</html>
`;
