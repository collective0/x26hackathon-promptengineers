const html = `<!doctype html>
<meta charset="utf-8">
<style>
  :root { color-scheme: dark; font: 14px system-ui, sans-serif; --surface: #131e27; --text: #f5f8fc; --muted: #a9bcce; --line: #2c4253; --accent: #adf0ee; }
  :root[data-mode="light"] { color-scheme: light; --surface: #eef7fa; --text: #172936; --muted: #405a6c; --line: #c7dae3; --accent: #185964; }
  body { margin: 0; background: var(--surface); color: var(--text); }
  main { box-sizing: border-box; padding: 14px 16px; overflow-wrap: anywhere; }
  small { color: var(--muted); }
  h1 { margin: 3px 0 8px; font-size: 17px; }
  p { margin: 0 0 11px; }
  dl { margin: 0 0 11px; display: flex; flex-wrap: wrap; gap: 8px; }
  dl:empty, [hidden] { display: none; }
  dl div { flex: 1; min-width: 58px; border: 1px solid var(--line); border-radius: 11px; padding: 6px 8px; }
  dt { color: var(--muted); font-size: 11px; }
  dd { margin: 2px 0 0; font-weight: 700; }
  button { border: 0; color: var(--accent); background: transparent; font: inherit; font-weight: 650; padding: 4px 0; text-align: left; cursor: pointer; }
</style>
<main>
  <small id="source"></small>
  <h1 id="title"></h1>
  <p id="detail"></p>
  <dl id="metrics"></dl>
  <button id="open" type="button" hidden></button>
</main>
<script>
  const node = id => document.getElementById(id);
  let lastHeight = 0;
  function resize() {
    const height = Math.ceil(document.querySelector("main").getBoundingClientRect().height);
    if (height && height !== lastHeight) {
      lastHeight = height;
      parent.postMessage({ type: "voiceos:resize", height }, "*");
    }
  }
  addEventListener("message", event => {
    const message = event.data;
    if (event.source !== parent || message?.type !== "voiceos:init") return;
    const data = message.data;
    document.documentElement.dataset.mode = message.theme?.mode ?? "dark";
    node("source").textContent = data.source;
    node("title").textContent = data.title;
    node("detail").textContent = data.detail;
    node("metrics").replaceChildren(...data.metrics.map(item => {
      const group = document.createElement("div");
      const label = document.createElement("dt");
      const value = document.createElement("dd");
      label.textContent = item.label;
      value.textContent = item.value;
      group.append(label, value);
      return group;
    }));
    const button = node("open");
    button.textContent = data.linkLabel;
    button.hidden = !data.url?.startsWith("https://");
    button.onclick = () => parent.postMessage({ type: "voiceos:openUrl", url: data.url }, "*");
    resize();
  });
  new ResizeObserver(resize).observe(document.querySelector("main"));
</script>`;

export function turnoverWidget({ title, source, detail, metrics = [], url, linkLabel }) {
  return { type: "widget", html, height: 180, label: "Turnover", data: { title, source, detail, metrics, url, linkLabel } };
}
