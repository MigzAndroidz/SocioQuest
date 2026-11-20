const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9222;
const USER_DATA = path.join(process.env.TEMP || "C:\\Temp", "chrome_cdp_mobile_" + Date.now());
const OUT_DIR = path.join(__dirname, "..", "exports", "mobile-tests");

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function run() {
  if (!fs.existsSync(OUT_DIR)) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
  }

  console.log("Spawning Chrome for mobile responsiveness verification...");
  const chrome = spawn(
    CHROME_PATH,
    [
      "--headless=new",
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${USER_DATA}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-background-networking",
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
  const consoleErrors = [];

  pageWs.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.method === "Runtime.consoleAPICalled") {
      if (msg.params.type === "error") {
        consoleErrors.push(msg.params.args.map((a) => a.value || a.description).join(" "));
      }
    }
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
  await sendPage("Runtime.enable");

  // TEST 1: Mobile Landscape (800x360)
  console.log("\n--- TEST 1: Mobile Landscape (800x360 Android) ---");
  await sendPage("Emulation.setDeviceMetricsOverride", {
    width: 800,
    height: 360,
    deviceScaleFactor: 2,
    mobile: true,
  });

  const port = 3001;
  const landscapeScreens = [
    { name: "mobile_800x360_title", url: `http://localhost:${port}/?screen=title` },
    { name: "mobile_800x360_gameplay", url: `http://localhost:${port}/?screen=exploration` },
    { name: "mobile_800x360_dialogue", url: `http://localhost:${port}/?screen=dialogue` },
    { name: "mobile_800x360_puzzle_doc", url: `http://localhost:${port}/?screen=puzzle_doc` },
    { name: "mobile_800x360_puzzle_temporal", url: `http://localhost:${port}/?screen=puzzle_temporal` },
    { name: "mobile_800x360_codex", url: `http://localhost:${port}/?screen=codex` },
    { name: "mobile_800x360_pause", url: `http://localhost:${port}/?screen=pause` },
  ];

  for (const s of landscapeScreens) {
    console.log(`Navigating to ${s.name}...`);
    await sendPage("Page.navigate", { url: s.url });
    await sleep(2000);

    const snap = await sendPage("Page.captureScreenshot", {
      format: "png",
      clip: { x: 0, y: 0, width: 800, height: 360, scale: 1 },
    });

    const file = path.join(OUT_DIR, `${s.name}.png`);
    fs.writeFileSync(file, Buffer.from(snap.result.data, "base64"));
    console.log(`Saved ${file}`);
  }

  // TEST 2: Portrait Check (390x844 iPhone)
  console.log("\n--- TEST 2: Mobile Portrait Orientation Check (390x844 iPhone) ---");
  await sendPage("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 3,
    mobile: true,
  });

  console.log("Navigating to Title Screen in Portrait...");
  await sendPage("Page.navigate", { url: `http://localhost:${port}/?screen=title` });
  await sleep(2000);

  const portraitSnap = await sendPage("Page.captureScreenshot", {
    format: "png",
    clip: { x: 0, y: 0, width: 390, height: 844, scale: 1 },
  });

  const portraitFile = path.join(OUT_DIR, "mobile_390x844_portrait_overlay.png");
  fs.writeFileSync(portraitFile, Buffer.from(portraitSnap.result.data, "base64"));
  console.log(`Saved ${portraitFile}`);

  console.log("\n--- VERIFICATION AUDIT RESULTS ---");
  console.log(`Captured ${landscapeScreens.length} landscape test screens + 1 portrait overlay check.`);
  console.log(`Console Errors detected: ${consoleErrors.length}`);
  if (consoleErrors.length > 0) {
    consoleErrors.forEach((err, idx) => console.log(`  [${idx + 1}] ${err}`));
  } else {
    console.log("✓ Zero console errors detected across all mobile tests!");
  }

  pageWs.close();
  ws.close();
  chrome.kill();
}

run().catch((e) => {
  console.error("Verification failed:", e);
  process.exit(1);
});
