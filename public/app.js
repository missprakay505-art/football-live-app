const matchesEl = document.getElementById("matches");
const noticeEl = document.getElementById("notice");
const searchEl = document.getElementById("search");
const refreshBtn = document.getElementById("refresh");
let allMatches = [];
let activeFilter = "all";

function isLive(m) {
  return ["1H","2H","HT","ET","P","LIVE","BT"].includes((m.status || "").toUpperCase());
}
function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}
function timeLabel(m) {
  if (m.elapsed != null && isLive(m)) return `${m.elapsed}'`;
  const labels = { NS:"ยังไม่เริ่ม", FT:"จบการแข่งขัน", AET:"ต่อเวลาพิเศษ", PEN:"จุดโทษ", HT:"พักครึ่ง", PST:"เลื่อน", CANC:"ยกเลิก", ABD:"ยุติการแข่งขัน" };
  return labels[m.status] || m.statusLong || m.status || "สถานะไม่ระบุ";
}
function render() {
  const query = searchEl.value.trim().toLowerCase();
  const filtered = allMatches.filter(m => {
    const matchesFilter = activeFilter === "all" || isLive(m);
    const haystack = `${m.league} ${m.country} ${m.home.name} ${m.away.name}`.toLowerCase();
    return matchesFilter && haystack.includes(query);
  });
  document.getElementById("allCount").textContent = allMatches.length;
  document.getElementById("liveCount").textContent = allMatches.filter(isLive).length;
  if (!filtered.length) {
    matchesEl.innerHTML = `<div class="empty">${allMatches.length ? "ไม่พบการแข่งขันที่ตรงกับการค้นหา" : "ขณะนี้ไม่พบรายการแข่งขันสดจาก API<br>ลองกดอัปเดตอีกครั้งในภายหลัง"}</div>`;
    return;
  }
  matchesEl.innerHTML = filtered.map(m => {
    const live = isLive(m);
    const homeLogo = m.home.logo ? `<img src="${safeText(m.home.logo)}" alt="" onerror="this.style.visibility='hidden'">` : `<span>⚽</span>`;
    const awayLogo = m.away.logo ? `<img src="${safeText(m.away.logo)}" alt="" onerror="this.style.visibility='hidden'">` : `<span>⚽</span>`;
    const score = m.homeScore == null || m.awayScore == null ? "– : –" : `${m.homeScore} : ${m.awayScore}`;
    const date = m.date ? new Date(m.date).toLocaleString("th-TH",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",timeZone:"Asia/Bangkok"}) : "";
    return `<article class="match">
      <div class="match-head"><div class="league">${safeText(m.league)} <span class="country">· ${safeText(m.country)}</span></div><span class="status ${live ? "live" : ""}">${live ? "● LIVE " : ""}${safeText(timeLabel(m))}</span></div>
      <div class="teams">
        <div class="team">${homeLogo}<span class="team-name">${safeText(m.home.name)}</span></div>
        <div class="score">${safeText(score)}<small>${live && m.elapsed != null ? "นาทีที่ "+safeText(m.elapsed) : "ผลการแข่งขัน"}</small></div>
        <div class="team away">${awayLogo}<span class="team-name">${safeText(m.away.name)}</span></div>
      </div>
      <div class="match-foot"><span>${safeText(date)}</span><span>${safeText(m.venue || m.round || "")}</span></div>
    </article>`;
  }).join("");
}
async function loadMatches() {
  refreshBtn.disabled = true;
  refreshBtn.innerHTML = "↻ <span>กำลังโหลด...</span>";
  noticeEl.className = "notice";
  noticeEl.textContent = "กำลังดึงข้อมูลการแข่งขันจาก API-Football...";
  try {
    const response = await fetch("/api/live", {cache:"no-store"});
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || data.error || JSON.stringify(data.details || ""));
    allMatches = data.matches || [];
    render();
    noticeEl.textContent = `พบการแข่งขัน ${data.count} รายการ · ข้อมูลจาก API-Football`;
    document.getElementById("updated").textContent = "อัปเดตล่าสุด " + new Date(data.updatedAt).toLocaleTimeString("th-TH");
  } catch (error) {
    noticeEl.className = "notice error";
    noticeEl.textContent = error.message + " — ตรวจสอบ API key และการเชื่อมต่อเซิร์ฟเวอร์";
    matchesEl.innerHTML = `<div class="empty">ยังโหลดผลบอลสดไม่ได้<br>โปรดตรวจสอบการตั้งค่าในไฟล์ .env และลองใหม่</div>`;
  } finally {
    refreshBtn.disabled = false;
    refreshBtn.innerHTML = "↻ <span>อัปเดต</span>";
  }
}
document.querySelectorAll(".tab").forEach(btn => btn.addEventListener("click", () => {
  document.querySelectorAll(".tab").forEach(b => b.classList.remove("active"));
  btn.classList.add("active"); activeFilter = btn.dataset.filter; render();
}));
searchEl.addEventListener("input", render);
refreshBtn.addEventListener("click", loadMatches);
loadMatches();
setInterval(loadMatches, 60000);
