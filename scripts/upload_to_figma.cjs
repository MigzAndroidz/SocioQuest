const fs = require("fs");
const path = require("path");

const uploads = [
  {
    targetNodeId: "48:2",
    file: "01_title_menu.png",
    url: "https://mcp.figma.com/mcp/upload/c5401302-116b-4624-9c02-c393de34eab6/submit?scaleMode=FILL&currentPageId=43%3A2",
  },
  {
    targetNodeId: "48:3",
    file: "02_timeline_map.png",
    url: "https://mcp.figma.com/mcp/upload/5a074d19-c65c-4032-801e-f7dab5334759/submit?scaleMode=FILL&currentPageId=43%3A2",
  },
  {
    targetNodeId: "48:4",
    file: "03_gameplay_hud.png",
    url: "https://mcp.figma.com/mcp/upload/3a604517-1c29-4722-b7ae-b0fbc00bcacc/submit?scaleMode=FILL&currentPageId=43%3A2",
  },
  {
    targetNodeId: "48:5",
    file: "04_dialogue_overlay.png",
    url: "https://mcp.figma.com/mcp/upload/21f40e5f-5962-4dbb-b56b-658b81195ba7/submit?scaleMode=FILL&currentPageId=43%3A2",
  },
  {
    targetNodeId: "48:6",
    file: "08_pause_modal.png",
    url: "https://mcp.figma.com/mcp/upload/4ec268ac-bf0a-4af8-93f6-b3a09b5a1d6a/submit?scaleMode=FILL&currentPageId=43%3A2",
  },
  {
    targetNodeId: "48:7",
    file: "05_puzzle_a_documentary.png",
    url: "https://mcp.figma.com/mcp/upload/883758b7-0787-4ddb-8e1c-62b832307772/submit?scaleMode=FILL&currentPageId=43%3A2",
  },
  {
    targetNodeId: "48:8",
    file: "06_puzzle_b_temporal.png",
    url: "https://mcp.figma.com/mcp/upload/0124f5f4-8d65-45ee-83ef-17fda8066f0a/submit?scaleMode=FILL&currentPageId=43%3A2",
  },
  {
    targetNodeId: "48:9",
    file: "07A_codex_verified.png",
    url: "https://mcp.figma.com/mcp/upload/23434bff-eea9-4be8-b53b-f08fb9ca1c66/submit?scaleMode=FILL&currentPageId=43%3A2",
  },
  {
    targetNodeId: "48:10",
    file: "07A_codex_anomaly.png",
    url: "https://mcp.figma.com/mcp/upload/62a32193-841b-44ef-8c96-81d93aff76d1/submit?scaleMode=FILL&currentPageId=43%3A2",
  },
  {
    targetNodeId: "48:11",
    file: "07B_completion_summary.png",
    url: "https://mcp.figma.com/mcp/upload/faf8c9eb-3abe-40ce-a1b3-a960a8a72d7c/submit?scaleMode=FILL&currentPageId=43%3A2",
  },
];

async function main() {
  const dir = path.join(__dirname, "..", "exports", "figma-screens");

  for (const item of uploads) {
    const filePath = path.join(dir, item.file);
    const buffer = fs.readFileSync(filePath);
    console.log(`Uploading ${item.file} (${buffer.length} bytes) to node ${item.targetNodeId}...`);

    const res = await fetch(item.url, {
      method: "POST",
      headers: {
        "Content-Type": "image/png",
        "Content-Length": buffer.length.toString(),
      },
      body: buffer,
    });

    const resText = await res.text();
    console.log(`Result for ${item.file}: HTTP ${res.status} - ${resText}`);
    if (!res.ok) {
      throw new Error(`Failed upload for ${item.file}: ${resText}`);
    }
  }

  console.log("All 10 screen frames successfully uploaded and placed onto Figma canvas!");
}

main().catch((err) => {
  console.error("Upload failed:", err);
  process.exit(1);
});
