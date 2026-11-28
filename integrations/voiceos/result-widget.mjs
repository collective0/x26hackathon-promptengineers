// Sandboxed VoiceOS result widget. VoiceOS gives the frame no network or storage,
// so everything is inline and the tool handler sends all figures in `data`.
// Contract: https://docs.voiceos.com/integrations/widgets
const html = `<!doctype html>
<meta charset="utf-8">
<style>
  :root { color-scheme: dark; font: 14px system-ui, sans-serif; --surface: #131e27; --text: #f5f8fc; --muted: #a9bcce; --line: #2c4253; --accent: #adf0ee; --good: #8be3a6; --bad: #ffb4a8; --radius: var(--k-radius, 26px); }
  :root[data-mode="light"] { color-scheme: light; --surface: #eef7fa; --text: #172936; --muted: #405a6c; --line: #c7dae3; --accent: #185964; --good: #1d6b3a; --bad: #9a2d20; }
  html, body { margin: 0; background: var(--surface); color: var(--text); border-radius: var(--radius); }
  main { box-sizing: border-box; padding: 14px 16px; overflow-wrap: anywhere; }
  small { color: var(--muted); }
  h1 { margin: 3px 0 6px; font-size: 17px; line-height: 1.25; }
  p { margin: 0 0 10px; }
  dl { margin: 0 0 10px; display: flex; flex-wrap: wrap; gap: 8px; }
  dl:empty, ol:empty, [hidden] { display: none; }
  dl div { flex: 1; min-width: 72px; border: 1px solid var(--line); border-radius: 11px; padding: 6px 8px; }
  dt { color: var(--muted); font-size: 11px; }
  dd { margin: 2px 0 0; font-weight: 700; }
  ol { margin: 0 0 10px; padding: 0; list-style: none; border-top: 1px solid var(--line); }
  li { display: flex; gap: 10px; justify-content: space-between; padding: 7px 0; border-bottom: 1px solid var(--line); }
  li span:first-child { min-width: 0; }
  li strong { display: block; font-size: 13px; }
  li small { display: block; font-size: 11.5px; }
  li b { white-space: nowrap; font-size: 13px; text-align: right; }
  .good { color: var(--good); } .bad { color: var(--bad); }
  button { border: 0; color: var(--accent); background: transparent; font: inherit; font-weight: 650; padding: 4px 0; text-align: left; cursor: pointer; }
</style>
<main>
  <small id="source"></small>
  <h1 id="title"></h1>
  <p id="detail"></p>
  <dl id="metrics"></dl>
  <ol id="rows"></ol>
  <small id="note"></small>
  <p></p>
  <button id="open" type="button" hidden></button>
</main>
<script>
  const node = id => document.getElementById(id);
  const el = (tag, text, className) => { const item = document.createElement(tag); item.textContent = text ?? ""; if (className) item.className = className; return item; };
  let lastHeight = 0;
  function resize() {
    if (document.hidden || !document.documentElement.offsetWidth) return;
    const height = Math.ceil(document.querySelector("main").getBoundingClientRect().height);
    if (height >= 8 && height !== lastHeight) {
      lastHeight = height;
      parent.postMessage({ type: "voiceos:resize", height }, "*");
    }
  }
  addEventListener("message", event => {
    const message = event.data;
    if (event.source !== parent || message?.type !== "voiceos:init") return;
    const data = message.data ?? {};
    document.documentElement.dataset.mode = message.theme?.mode ?? "dark";
    if (typeof message.radius === "number") document.documentElement.style.setProperty("--k-radius", message.radius + "px");
    node("source").textContent = data.source ?? "Turnover";
    node("title").textContent = data.title ?? "";
    node("detail").textContent = data.detail ?? "";
    node("detail").hidden = !data.detail;
    node("note").textContent = data.note ?? "";
    node("metrics").replaceChildren(...(data.metrics ?? []).map(item => {
      const group = document.createElement("div");
      group.append(el("dt", item.label), el("dd", item.value, item.tone));
      return group;
    }));
    node("rows").replaceChildren(...(data.rows ?? []).map(row => {
      const item = document.createElement("li");
      const text = document.createElement("span");
      text.append(el("strong", row.title), el("small", row.subtitle));
      item.append(text, el("b", row.trailing, row.tone));
      return item;
    }));
    const button = node("open");
    button.textContent = data.linkLabel ?? "Open in Turnover";
    button.hidden = !String(data.url ?? "").startsWith("https://");
    button.onclick = () => parent.postMessage({ type: "voiceos:openUrl", url: data.url }, "*");
    resize();
  });
  new ResizeObserver(resize).observe(document.documentElement);
</script>`;

const clip = (value, length) => typeof value === "string" ? value.slice(0, length) : value;

/**
 * @param {{ title: string, source: string, detail?: string, note?: string, url?: string, linkLabel?: string,
 *   metrics?: { label: string, value: string, tone?: "good" | "bad" }[],
 *   rows?: { title: string, subtitle?: string, trailing?: string, tone?: "good" | "bad" }[] }} card
 */
export function turnoverWidget({ title, source, detail = "", note = "", metrics = [], rows = [], url, linkLabel }) {
  const data = {
    title: clip(title, 90), source: clip(source, 80), detail: clip(detail, 240), note: clip(note, 240), url, linkLabel,
    metrics: metrics.slice(0, 4).map((item) => ({ ...item, label: clip(item.label, 30), value: clip(item.value, 24) })),
    rows: rows.slice(0, 6).map((row) => ({ ...row, title: clip(row.title, 70), subtitle: clip(row.subtitle ?? "", 90), trailing: clip(row.trailing ?? "", 24) })),
  };
  const height = Math.min(420, 150 + (data.metrics.length ? 56 : 0) + data.rows.length * 46 + (data.note ? 30 : 0));
  return { type: "widget", html, height, label: clip(`Turnover: ${title}`, 60), data };
}
