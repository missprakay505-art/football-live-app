require("dotenv").config();
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.API_FOOTBALL_KEY;
const TIMEZONE = process.env.TIMEZONE || "Asia/Bangkok";
const API_BASE = "https://v3.football.api-sports.io";

app.use(express.static(path.join(__dirname, "public")));

app.get("/api/live", async (req, res) => {
  if (!API_KEY) {
    return res.status(503).json({
      error: "ยังไม่ได้ตั้งค่า API key",
      message: "เพิ่ม API_FOOTBALL_KEY ในไฟล์ .env แล้วเริ่มเซิร์ฟเวอร์ใหม่"
    });
  }
  try {
    const response = await fetch(`${API_BASE}/fixtures?live=all&timezone=${encodeURIComponent(TIMEZONE)}`, {
      headers: { "x-apisports-key": API_KEY }
    });
    const payload = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        error: "Football API ตอบกลับไม่สำเร็จ",
        details: payload.errors || payload.message || response.statusText
      });
    }
    if (payload.errors && Object.keys(payload.errors).length) {
      return res.status(502).json({ error: "Football API แจ้งข้อผิดพลาด", details: payload.errors });
    }
    const matches = (payload.response || []).map(item => {
      const f = item.fixture || {};
      const l = item.league || {};
      const h = item.teams?.home || {};
      const a = item.teams?.away || {};
      const s = f.status || {};
      return {
        id: f.id,
        date: f.date,
        league: l.name || "ไม่ทราบลีก",
        country: l.country || "",
        round: l.round || "",
        home: { name: h.name || "ทีมเจ้าบ้าน", logo: h.logo || "" },
        away: { name: a.name || "ทีมเยือน", logo: a.logo || "" },
        homeScore: item.goals?.home,
        awayScore: item.goals?.away,
        status: s.short || "",
        statusLong: s.long || "",
        elapsed: s.elapsed,
        venue: f.venue?.name || ""
      };
    });
    res.set("Cache-Control", "no-store");
    res.json({ matches, updatedAt: new Date().toISOString(), count: matches.length });
  } catch (error) {
    res.status(500).json({ error: "เชื่อมต่อผู้ให้บริการข้อมูลฟุตบอลไม่ได้", details: error.message });
  }
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, apiKeyConfigured: Boolean(API_KEY), timezone: TIMEZONE });
});

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

app.listen(PORT, () => {
  console.log(`FOOTBALL LIVE เปิดที่ http://localhost:${PORT}`);
});