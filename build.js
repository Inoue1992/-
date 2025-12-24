javascript


// build.js
import fs from "fs";
import https from "https";
import XLSX from "xlsx";

const EXCEL_URL = "https://db.ffcr.or.jp/front/food_group_detail?id=7300&ex=excel";
const OUT = "data.json";

function download(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode !== 200) return reject(new Error("HTTP " + res.statusCode));
      const chunks = [];
      res.on("data", (d) => chunks.push(d));
      res.on("end", () => resolve(Buffer.concat(chunks)));
    }).on("error", reject);
  });
}

function normalize(s) {
  if (!s) return "";
  const z2h = (t) => t.replace(/[！-～]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0)).replace(/　/g, " ");
  const kata2hira = (t) => t.replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
  return kata2hira(z2h(String(s))).trim().toLowerCase();
}

(async () => {
  const buf = await download(EXCEL_URL);
  const wb = XLSX.read(buf, { type: "buffer" });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false });
  if (!rows.length) throw new Error("Excelが空です。");
  const header = rows[0].map(h => String(h ?? "").trim());
  // 列検出（簡易）
  const nameIdx = header.findIndex(h => /農薬|成分|有効成分|物質/.test(h));
  const limitIdx = header.findIndex(h => /基準|規格|許容|ppm|mg\/kg|mg／kg/i.test(h));
  if (nameIdx < 0 || limitIdx < 0) throw new Error("対象列が特定できません: " + JSON.stringify(header));

  const data = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i] || [];
    const name = String(r[nameIdx] ?? "").trim();
    const limit = String(r[limitIdx] ?? "").trim();
    if (!name && !limit) continue;
    data.push({ name, nameN: normalize(name), limit });
  }
  fs.writeFileSync(OUT, JSON.stringify({ updatedAt: new Date().toISOString(), rows: data }, null, 2));
  console.log("Wrote", OUT, data.length, "rows");
})().catch(e => {
  console.error(e);
  process.exit(1);
});