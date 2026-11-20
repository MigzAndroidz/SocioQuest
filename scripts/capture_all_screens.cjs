const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9222;
const USER_DATA = path.join(process.env.TEMP || "C:\\Temp", "chrome_cdp_screens_" + Date.now());
const OUT_DIR = path.join(__dirname, "..", "exports", "figma-screens");

const SCREENS = [
  {
    id: "01_title_menu",
    title: "01 - Title & Main Menu",
    url: "http://localhost:3000/?screen=title",
    wait: 2000,
  },
  {
    id: "02_timeline_map",
    title: "02 - Interactive Timeline Map",
    url: "http://localhost:3000/?screen=timeline_map",
    wait: 2000,
  },
  {
    id: "03_gameplay_hud",
    title: "03 - 2D Side-Scrolling Gameplay & HUD",
    url: "http://localhost:3000/?screen=exploration",
    wait: 2500,
  },
  {
    id: "04_dialogue_overlay",
    title: "04 - NPC Dialogue Overlay",
    url: "http://localhost:3000/?screen=dialogue",
    wait: 2200,
  },
  {
    id: "05_puzzle_a_documentary",
    title: "05 - Puzzle A: Documentary Anomaly",
    url: "http://localhost:3000/?screen=puzzle_doc",
    wait: 2000,
  },
  {
    id: "06_puzzle_b_temporal",
    title: "06 - Puzzle B: Temporal Anomaly",
    url: "http://localhost:3000/?screen=puzzle_temporal",
    wait: 2000,
  },
  {
    id: "07A_codex_verified",
    title: "07A - Historical Codex (Verified Facts tab)",
    url: "http://localhost:3000/?screen=codex_facts",
    wait: 2000,
  },
  {
    id: "07A_codex_anomaly",
    title: "07A - Historical Codex (Anomaly Notes tab)",
    url: "http://localhost:3000/?screen=codex_anomalies",
    wait: 2000,
  },
  {
    id: "07B_completion_summary",
    title: "07B - Chapter 1 Completion Summary",
    url: "http://localhost:3000/?screen=completion",
    wait: 2000,
  },
  {
    id: "08_pause_modal",
    title: "08 - Pause / Settings Modal",
    url: "http://localhost:3000/?screen=pause",
    wait: 2000,
  },
];

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function run() {
  if (!fs.existsSync(OUT_DIR)) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
  }

  console.log("Spawning Chrome CDP process...");
  const chrome = spawn(
    CHROME_PATH,
    [
      "--headless=new",
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${USER_DATA}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-background-networking",
      "--disable-features=Translate,OptimizationHints",
      "--hide-scrollbars",
      "about:blank",
    ],
    { stdio: "ignore" }
  );

  let wsUrl = null;
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (res.ok) {
        const data = await res.json();
        wsUrl = data.webSocketDebuggerUrl;
        break;
      }
    } catch {}
    await sleep(300);
  }

  if (!wsUrl) {
    chrome.kill();
    throw new Error("Could not connect to Chrome DevTools port");
  }

  console.log("Connected to Chrome:", wsUrl);

  const ws = new WebSocket(wsUrl);
  await new Promise((resolve) => (ws.onopen = resolve));

  let idCounter = 1;
  const pending = new Map();

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    }
  };

  function send(method, params = {}) {
    return new Promise((resolve) => {
      const id = idCounter++;
      pending.set(id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  const targetRes = await send("Target.createTarget", { url: "about:blank" });
  const targetId = targetRes.result.targetId;

  const pageWsUrl = `ws://127.0.0.1:${PORT}/devtools/page/${targetId}`;
  const pageWs = new WebSocket(pageWsUrl);
  await new Promise((resolve) => (pageWs.onopen = resolve));

  const pagePending = new Map();
  pageWs.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pagePending.has(msg.id)) {
      pagePending.get(msg.id)(msg);
      pagePending.delete(msg.id);
    }
  };

  function sendPage(method, params = {}) {
    return new Promise((resolve) => {
      const id = idCounter++;
      pagePending.set(id, resolve);
      pageWs.send(JSON.stringify({ id, method, params }));
    });
  }

  await sendPage("Page.enable");
  await sendPage("Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 720,
    deviceScaleFactor: 1,
    mobile: false,
  });

  const manifest = [];

  for (const s of SCREENS) {
    console.log(`[${s.id}] Navigating to ${s.title} (${s.url})...`);
    await sendPage("Page.navigate", { url: s.url });
    await sleep(s.wait);

    console.log(`[${s.id}] Capturing 1280x720 screenshot...`);
    const snap = await sendPage("Page.captureScreenshot", {
      format: "png",
      clip: { x: 0, y: 0, width: 1280, height: 720, scale: 1 },
    });

    const filename = `${s.id}.png`;
    const filepath = path.join(OUT_DIR, filename);
    fs.writeFileSync(filepath, Buffer.from(snap.result.data, "base64"));
    console.log(`[${s.id}] Saved to ${filepath}`);

    manifest.push({
      id: s.id,
      title: s.title,
      filename,
      filepath,
    });
  }

  fs.writeFileSync(
    path.join(OUT_DIR, "manifest.json"),
    JSON.stringify(manifest, null, 2)
  );

  console.log(`Successfully captured all ${manifest.length} screens!`);

  pageWs.close();
  ws.close();
  chrome.kill();
}

run().catch((e) => {
  console.error("Capture failed:", e);
  process.exit(1);
});
