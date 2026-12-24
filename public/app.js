"use strict";
/* FARIDA BRIDAL — frontend (bymatt) */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const px = (id) => "https://images.pexels.com/photos/" + id + "/pexels-photo-" + id + ".jpeg?auto=compress&cs=tinysrgb&w=900";
const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtRp = (n) => "Rp" + Number(n || 0).toLocaleString("id-ID");
const digits = (v) => String(v || "").replace(/\D/g, "");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

document.addEventListener("error", (e) => {
  const t = e.target;
  if (t && t.tagName === "IMG" && !t.classList.contains("img-fallback")) window.imgFallback(t);
}, true);
window.imgFallback = function (img) {
  img.onerror = null;
  img.classList.add("img-fallback");
  img.removeAttribute("src");
  img.alt = img.alt || "Foto FARIDA BRIDAL";
};

const DEFAULTS = {
  settings: { whatsapp: "", instagram: "", area: "", tagline: "", trial_credit: 750000, trial_active: true, bridal_circle_text: "", dp_percent: 30, companion_price: 350000, hero_img: "", hero_secondary_img: "" },
  packages: [
    { id: "essential", name: "Essential", price: 1850000, desc: "Harga contoh. Untuk akad atau acara kecil.", featured: false, active: true, sort: 1,
      features: ["Makeup pengantin 1 look", "Hairdo / hijab do sederhana", "Bulu mata", "Touch-up kit mini", "Konsultasi look via WhatsApp"] },
    { id: "signature", name: "Signature", price: 3500000, desc: "Harga contoh. Akad sampai resepsi, termasuk retouch.", featured: true, active: true, sort: 2,
      features: ["Makeup akad + retouch resepsi", "Hairdo / hijab do + aksesoris", "Bulu mata", "Pendampingan hingga acara dimulai", "Touch-up kit lengkap", "Konsultasi look"] },
    { id: "royal", name: "Royal", price: 6500000, desc: "Harga contoh. Paket paling lengkap di daftar ini.", featured: false, active: true, sort: 3,
      features: ["Semua isi paket Signature", "Trial makeup termasuk", "Makeup ibu pengantin (1 orang)", "Tim pendamping", "Retouch & ganti look resepsi", "Dokumentasi behind-the-scenes"] },
  ],
  addons: [
    { id: "a1", name: "Makeup pendamping / bridesmaid", price: 350000, active: true },
    { id: "a2", name: "Makeup ibu pengantin", price: 500000, active: true },
    { id: "a3", name: "Hairdo / hijab do tambahan", price: 300000, active: true },
    { id: "a4", name: "Retouch & ganti look", price: 750000, active: true },
    { id: "a5", name: "Sewa aksesoris", price: 250000, active: true },
  ],
  portfolio: [
    [9787664, "Akad"], [30723898, "Hijab"], [10194023, "Resepsi"], [8857147, "Prewedding"],
    [12898461, "Hijab"], [10074791, "Resepsi"], [13795806, "Wisuda"], [31888305, "Prewedding"],
    [33998901, "Akad"], [3285177, "Adat"], [10258452, "Hijab"], [10074823, "Wisuda"],
  ].map((p, i) => ({ id: "pf" + i, title: "Contoh look " + p[1] + " " + (i + 1), category: p[1], img: px(p[0]), active: true, sort: i })),
  testimonials: [
    { id: "t1", name: "Contoh testimoni akad", event: "Contoh", active: true, text: "Di sini nanti tertulis pengalaman pengantin asli setelah Farida mengisinya." },
    { id: "t2", name: "Contoh testimoni hijab", event: "Contoh", active: true, text: "Bagian ini masih contoh tampilan. Jangan jadikan patokan sebelum testimoni asli masuk." },
    { id: "t3", name: "Contoh testimoni adat", event: "Contoh", active: true, text: "Testimoni asli dari pengantin Farida akan menggantikan tulisan contoh ini." },
  ],
  faqs: [
    { id: "f1", active: true, q: "Berapa lama proses makeup pengantin?", a: "Perkiraan awalnya 2–3 jam, termasuk hairdo/hijab do. Jam pastinya Farida konfirmasi setelah tahu jam acara dan busana Anda, supaya tidak terburu-buru." },
    { id: "f2", active: true, q: "Apakah ada trial makeup?", a: "Ada. Saat trial, look dicoba dulu di wajah Anda. Bila kredit trial sedang aktif, biayanya mengurangi DP booking. Besarnya tampil di kalkulator." },
    { id: "f3", active: true, q: "Bagaimana cara menahan tanggal?", a: "Ketuk Tahan Tanggal 24 Jam di website ini, atau langsung booking. Tanggal resmi terkunci setelah DP diterima dan dikonfirmasi Farida." },
    { id: "f4", active: true, q: "Apakah melayani makeup hijab dan adat?", a: "Ya. Tulis jenis hijab atau adat dan aksesoris yang Anda pakai saat booking, supaya Farida bisa menyiapkan penataannya." },
    { id: "f5", active: true, q: "Apakah bisa makeup untuk keluarga dan bridesmaid?", a: "Bisa. Isi jumlah pendamping yang ikut makeup di kalkulator atau form booking. Jadwalnya diatur dari jumlah itu." },
  ],
  availability: { blocked: [], booked: [], held: [] },
};

const LOOKS = [
  { name: "Ivory Akad", img: px(9787664), desc: "Untuk ijab kabul: riasan bersih, kulit terlihat sehat, warna lembut di mata dan bibir." },
  { name: "Hijab Champagne", img: px(30723895), desc: "Hijab ditata rapi, riasan lembut, detail emas secukupnya. Cocok akad sampai resepsi." },
  { name: "Royal Resepsi", img: px(10194023), desc: "Untuk resepsi: mata lebih tegas, bibir lebih berani, hasil akhir satin untuk foto." },
  { name: "Adat Heritage", img: px(36501671), desc: "Riasan dan aksesoris diselaraskan dengan busana adat yang Anda kenakan." },
];

let state = JSON.parse(JSON.stringify(DEFAULTS));
let usingExample = { packages: true, portfolio: true, testimonials: true };

/* ---------- Toast ---------- */
let toastTimer = null;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add("hidden"), 4200);
}

/* ---------- WhatsApp ---------- */
function normalizeWaNum(v) { let n = digits(v); if (n.startsWith("0")) n = "62" + n.slice(1); return n; }
function waLink(contextText) {
  const num = normalizeWaNum(state.settings.whatsapp);
  if (num) {
    window.open("https://wa.me/" + num + "?text=" + encodeURIComponent(contextText), "_blank", "noopener");
  } else {
    closeLightbox();
    const notes = $("#bookingForm").elements.notes;
    if (contextText && !notes.value.includes(contextText.slice(0, 60))) {
      notes.value = (notes.value ? notes.value + "\n" : "") + contextText;
      updateSummary();
    }
    document.getElementById("booking").scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
    toast("Nomor WhatsApp Farida belum terisi. Pilihan Anda sudah masuk catatan booking. Lengkapi form itu, lalu kirim.");
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-wa]");
  if (b) waLink(b.getAttribute("data-wa"));
  const lw = e.target.closest("[data-look-wa]");
  if (lw) { const l = LOOKS[Number(lw.getAttribute("data-look-wa"))]; if (l) waLink("Halo FARIDA BRIDAL, saya suka look \"" + l.name + "\" di website. Tanggal acara saya: . Paket dan harga finalnya bagaimana?"); }
});
/* Tombol Admin: delegasi dokumen sejak awal agar selalu hidup walau
   bagian lain script bermasalah; openAdmin ter-hoist sebagai function. */
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-open-admin]");
  if (b) { e.preventDefault(); openAdmin(); }
});

/* ---------- API helper ---------- */
async function api(path, opts) {
  const res = await fetch(path, Object.assign({ headers: { "Content-Type": "application/json" } }, opts || {}));
  let data = {};
  try { data = await res.json(); } catch (_) { /* abaikan */ }
  return { status: res.status, data };
}
const post = (path, body, csrf) => api(path, {
  method: "POST",
  headers: Object.assign({ "Content-Type": "application/json" }, csrf ? { "x-csrf": csrf } : {}),
  body: JSON.stringify(body || {}),
});

function validWa(v) { const d = digits(v); return d.length >= 9 && d.length <= 15; }
function fmtDateID(iso) {
  if (!iso) return "-";
  const d = new Date(iso + (iso.length === 10 ? "T00:00:00" : ""));
  return isNaN(d) ? iso : d.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}
function todayISO() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

/* ---------- Render: umum ---------- */
function renderSettings() {
  const s = state.settings;
  if (s.tagline) $("#heroTagline").textContent = s.tagline;
  if (s.area) { $("#heroArea").textContent = "Makeup Pengantin · " + s.area; $("#footerArea").textContent = "Melayani " + s.area; }
  if (s.bridal_circle_text) $("#circleText").textContent = s.bridal_circle_text;
  const ig = $("#footerIg");
  if (s.instagram) {
    const handle = String(s.instagram).replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/\/$/, "");
    ig.href = "https://instagram.com/" + handle;
    ig.textContent = "Instagram @" + handle; ig.hidden = false; ig.style.display = "";
  } else { ig.style.display = "none"; }
  if (s.hero_img) { const h = $("#heroImg"); if (h && h.getAttribute("src") !== s.hero_img) h.src = s.hero_img; }
  if (s.hero_secondary_img) { const h2 = $("#heroSecondaryImg"); if (h2 && h2.getAttribute("src") !== s.hero_secondary_img) h2.src = s.hero_secondary_img; }
  const trialInfo = s.trial_active
    ? "(biaya trial mengurangi DP sebesar " + fmtRp(s.trial_credit) + ")"
    : "(pengurang DP dari trial sedang tidak aktif)";
  $("#estTrialInfo").textContent = trialInfo;
  $("#bkTrialInfo").textContent = trialInfo;
}

function renderMarquee() {
  const words = ["Akad", "Resepsi", "Hijab Bridal", "Adat", "Prewedding", "Wisuda", "Trial Makeup", "Bridal Circle"];
  const seq = words.map((w) => "<span>" + w + "</span>").join("");
  $("#marqueeTrack").innerHTML = seq + seq;
}

function renderLooks() {
  $("#looksGrid").innerHTML = LOOKS.map((l, i) =>
    '<article class="look-card reveal"><img src="' + l.img + '" alt="Signature look ' + esc(l.name) + '" loading="' + (i < 2 ? "eager" : "lazy") + '" decoding="async">' +
    '<div class="look-body"><h3>' + esc(l.name) + "</h3><p>" + esc(l.desc) + "</p>" +
    '<button class="btn btn-gold btn-sm" type="button" data-look-wa="' + i + '">Tanya Look Ini di WhatsApp</button></div></article>'
  ).join("");
}

/* ---------- Portofolio ---------- */
const PF_CATS = ["Semua", "Akad", "Resepsi", "Adat", "Hijab", "Prewedding", "Wisuda"];
let pfFilter = "Semua";
function renderPortfolio() {
  $("#portfolioNote").style.display = usingExample.portfolio ? "" : "none";
  $("#portfolioFilters").innerHTML = PF_CATS.map((c) =>
    '<button type="button" role="tab" class="filter-btn' + (c === pfFilter ? " active" : "") + '" data-cat="' + c + '">' + c + "</button>").join("");
  $$("#portfolioFilters .filter-btn").forEach((b) => b.addEventListener("click", () => { pfFilter = b.dataset.cat; renderPortfolio(); }));
  const items = state.portfolio.filter((p) => p.active !== false && (pfFilter === "Semua" || p.category === pfFilter))
    .slice().sort((a, b) => (a.sort || 0) - (b.sort || 0));
  $("#portfolioGrid").innerHTML = items.length ? items.map((p, idx) =>
    '<figure class="pf-item" tabindex="0" role="button" aria-label="Lihat foto ' + esc(p.title) + '" data-pf="' + esc(p.id) + '"><span class="pf-media"><img src="' + esc(p.img) + '" alt="' + esc(p.title) + " — " + esc(p.category) + '" loading="' + (idx < 4 ? "eager" : "lazy") + '" decoding="async"></span>' +
    "<figcaption><span>" + esc(p.title) + '</span><span class="pf-cat">' + esc(p.category) + "</span></figcaption></figure>").join("")
    : '<p class="muted">Belum ada foto di kategori ini. Coba kategori lain.</p>';
  $$(".pf-item img").forEach((img) => {
    const done = () => img.classList.add("loaded");
    if (img.complete && img.naturalWidth) done(); else img.addEventListener("load", done, { once: true });
  });
  $$(".pf-item").forEach((el) => {
    const open = () => openLightbox(items.find((p) => String(p.id) === el.dataset.pf));
    el.addEventListener("click", open);
    el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  });
}
let lightboxItem = null, lightboxReturnFocus = null;
function openLightbox(p) {
  if (!p) return;
  lightboxItem = p;
  const img = $("#lightboxImg");
  img.classList.remove("img-fallback"); img.onerror = function () { imgFallback(img); };
  img.src = p.img; img.alt = p.title + " — " + p.category;
  $("#lightboxTitle").textContent = p.title;
  $("#lightboxCat").textContent = p.category;
  lightboxReturnFocus = document.activeElement;
  $("#lightbox").classList.remove("hidden");
  document.body.style.overflow = "hidden";
  requestAnimationFrame(() => $("#lightbox").classList.add("open"));
  $("#lightboxClose").focus();
}
function closeLightbox() {
  const lb = $("#lightbox");
  if (!lb || lb.classList.contains("hidden")) return;
  lb.classList.remove("open"); lb.classList.add("hidden");
  if ($("#adminPanel").classList.contains("hidden")) document.body.style.overflow = "";
  if (lightboxReturnFocus && lightboxReturnFocus.focus) lightboxReturnFocus.focus();
}
$("#lightboxClose").addEventListener("click", closeLightbox);
$("#lightbox").addEventListener("click", (e) => { if (e.target.id === "lightbox") closeLightbox(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeLightbox(); });
$("#lightboxWa").addEventListener("click", () => {
  if (!lightboxItem) return;
  waLink("Halo FARIDA BRIDAL, saya melihat \"" + lightboxItem.title + "\" (" + lightboxItem.category + ") di website. Tanggal acara saya: . Look seperti ini masuk paket apa?");
});

/* ---------- Paket, add-on, estimasi ---------- */
function activePackages() {
  return state.packages.filter((p) => p.active !== false).slice().sort((a, b) => (a.sort || 0) - (b.sort || 0));
}
function activeAddons() {
  // Makeup pendamping dihitung lewat kolom jumlah pendamping agar tidak dobel.
  return state.addons.filter((a) => a.active !== false && !/pendamping|bridesmaid/i.test(a.name || ""));
}
function companionPrice() { return Number(state.settings.companion_price || 350000); }
function clampCompanions(v) { return Math.min(30, Math.max(0, Math.round(Number(v || 0)))); }

function renderPackages() {
  $("#packageNote").style.display = usingExample.packages ? "" : "none";
  $("#packagesGrid").innerHTML = activePackages().map((p) =>
    '<article class="pkg' + (p.featured ? " featured" : "") + ' reveal">' +
    (p.featured ? '<span class="pkg-badge">Pilihan Farida</span>' : "") +
    "<h3>" + esc(p.name) + '</h3><p class="' + (p.featured ? "muted-light" : "muted") + '">' + esc(p.desc || "") + "</p>" +
    '<p class="pkg-price">' + fmtRp(p.price) + "</p><ul>" +
    (Array.isArray(p.features) ? p.features : []).map((f) => "<li>" + esc(f) + "</li>").join("") + "</ul>" +
    '<button class="btn ' + (p.featured ? "btn-gold" : "btn-outline") + '" type="button" data-pkg-choose="' + esc(p.id) + '">Hitung Paket Ini</button>' +
    '<button class="btn btn-ghost" type="button" data-pkg-wa="' + esc(p.id) + '">Tanya via WhatsApp</button></article>'
  ).join("");
  $$("[data-pkg-choose]").forEach((b) => b.addEventListener("click", () => {
    $("#estPackage").value = b.dataset.pkgChoose;
    $("#bkPackage").value = b.dataset.pkgChoose;
    $("#holdPackage").value = pkgById(b.dataset.pkgChoose).name;
    updateEstimate(); updateSummary();
    document.getElementById("estimator").scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
  }));
  $$("[data-pkg-wa]").forEach((b) => b.addEventListener("click", () => {
    const p = pkgById(b.dataset.pkgWa);
    waLink("Halo FARIDA BRIDAL, saya tanya paket " + p.name + " yang tampil " + fmtRp(p.price) + " di website. Itu harga final atau masih contoh? Tanggal acara saya: .");
  }));
}
function pkgById(id) { return activePackages().find((p) => String(p.id) === String(id)) || activePackages()[0] || { name: "-", price: 0 }; }

function addonCheckboxes(containerId, prefix) {
  $(containerId).innerHTML = activeAddons().length ? activeAddons().map((a) =>
    '<label class="addon-item"><span><input type="checkbox" class="' + prefix + '-addon" value="' + esc(a.id) + '"> ' + esc(a.name) +
    "</span><strong>" + fmtRp(a.price) + "</strong></label>").join("")
    : '<p class="muted">Belum ada tambahan yang bisa dipilih.</p>';
}
function selectedAddons(prefix) {
  return $$("." + prefix + "-addon:checked").map((c) => activeAddons().find((a) => String(a.id) === c.value)).filter(Boolean);
}
function calcEstimate(pkg, companions, addons, trial) {
  const billable = Math.max(0, clampCompanions(companions) - Number(pkg.included_companions || 0));
  const estimate = Number(pkg.price || 0) + billable * companionPrice() +
    addons.reduce((s, a) => s + Number(a.price || 0), 0);
  const dpPercent = Number(state.settings.dp_percent || 30);
  const grossDp = Math.round(estimate * dpPercent / 100);
  const credit = trial && state.settings.trial_active
    ? Math.min(Number(state.settings.trial_credit || 0), Math.max(0, grossDp - Math.min(100000, grossDp))) : 0;
  const dpDue = grossDp - credit;
  return { estimate, dpDue, credit, dpPercent };
}
function fillPackageSelects() {
  const prev = { est: $("#estPackage").value, bk: $("#bkPackage").value, hold: $("#holdPackage").value,
    estAddons: selectedAddons("est").map((a) => String(a.id)), bkAddons: selectedAddons("bk").map((a) => String(a.id)) };
  const opts = activePackages().map((p) => '<option value="' + esc(p.id) + '">' + esc(p.name) + " — " + fmtRp(p.price) + "</option>").join("");
  $("#estPackage").innerHTML = opts;
  $("#bkPackage").innerHTML = opts;
  $("#holdPackage").innerHTML = activePackages().map((p) => '<option value="' + esc(p.name) + '">' + esc(p.name) + "</option>").join("");
  const feat = activePackages().find((p) => p.featured);
  if (feat && !prev.est) { $("#estPackage").value = feat.id; $("#bkPackage").value = feat.id; $("#holdPackage").value = feat.name; }
  if (prev.est) $("#estPackage").value = prev.est;
  if (prev.bk) $("#bkPackage").value = prev.bk;
  if (prev.hold) $("#holdPackage").value = prev.hold;
  addonCheckboxes("#estAddons", "est");
  addonCheckboxes("#bkAddons", "bk");
  $$(".est-addon").forEach((c) => { c.checked = prev.estAddons.includes(c.value); c.addEventListener("change", updateEstimate); });
  $$(".bk-addon").forEach((c) => { c.checked = prev.bkAddons.includes(c.value); c.addEventListener("change", updateSummary); });
}
function updateEstimate() {
  const pkg = pkgById($("#estPackage").value);
  const companions = clampCompanions($("#estCompanions").value);
  const addons = selectedAddons("est");
  const trial = $("#estTrial").checked;
  const r = calcEstimate(pkg, companions, addons, trial);
  $("#estResult").innerHTML =
    "<div>Paket <strong>" + esc(pkg.name) + "</strong> · Pendamping makeup " + companions + " orang · Tambahan " + addons.length + "</div>" +
    '<div class="big">Perkiraan total ' + fmtRp(r.estimate) + "</div>" +
    "<div>DP " + r.dpPercent + "%" + (r.credit ? ", dikurangi biaya trial " + fmtRp(r.credit) : "") +
    ": <strong>" + fmtRp(r.dpDue) + "</strong></div>" +
    '<div class="muted">Ini perkiraan dari harga yang tampil. Harga final dan tanggal dikonfirmasi Farida lewat WhatsApp.</div>';
  return Object.assign({ pkg, companions, addons, trial }, r);
}
["estPackage", "estCompanions", "estTrial"].forEach((id) =>
  document.getElementById(id).addEventListener("change", updateEstimate));
$("#estCompanions").addEventListener("input", updateEstimate);
$("#estToBooking").addEventListener("click", () => {
  const r = updateEstimate();
  $("#bkPackage").value = r.pkg.id;
  $("#bookingForm").elements.companions.value = r.companions;
  $("#bkTrial").checked = r.trial;
  $$(".bk-addon").forEach((c) => { c.checked = r.addons.some((a) => String(a.id) === c.value); });
  updateSummary();
  document.getElementById("booking").scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
});
$("#estWa").addEventListener("click", () => {
  const r = updateEstimate();
  waLink("Halo FARIDA BRIDAL, hitungan saya dari website: paket " + r.pkg.name + ", pendamping makeup " + r.companions +
    " orang, tambahan " + (r.addons.map((a) => a.name).join(", ") || "-") + (r.trial ? ", dengan trial" : "") +
    ". Perkiraan total " + fmtRp(r.estimate) + ", DP " + fmtRp(r.dpDue) + ". Tanggal acara saya: . Mohon konfirmasi harga final dan tanggalnya.");
});

/* ---------- Kalender ---------- */
function dateStatus(iso) {
  const av = state.availability || {};
  if ((av.blocked || []).includes(iso) || (av.booked || []).includes(iso)) return "full";
  if ((av.held || []).includes(iso)) return "held";
  return "avail";
}
let calOffset = 0;
function renderCalendars() {
  const now = new Date();
  const months = [0, 1].map((off) => new Date(now.getFullYear(), now.getMonth() + calOffset + off, 1));
  $("#calendars").innerHTML = months.map((m) => {
    const y = m.getFullYear(), mo = m.getMonth();
    const firstDow = (new Date(y, mo, 1).getDay() + 6) % 7; // Senin=0
    const days = new Date(y, mo + 1, 0).getDate();
    let cells = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((d) => '<div class="cal-dow">' + d + "</div>").join("");
    for (let i = 0; i < firstDow; i++) cells += '<div class="cal-empty"></div>';
    for (let d = 1; d <= days; d++) {
      const iso = y + "-" + String(mo + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0");
      const st = dateStatus(iso);
      const past = iso < todayISO();
      const cls = "cal-day" + (past ? " past" : st === "full" ? " full" : st === "held" ? " held" : "") + (iso === todayISO() ? " today" : "");
      const label = st === "full" ? "Penuh" : st === "held" ? "Sedang ditahan orang lain" : "Tersedia";
      cells += '<button type="button" class="' + cls + '" data-date="' + iso + '"' + (past || st === "full" ? " disabled" : "") +
        ' aria-label="' + fmtDateID(iso) + " — " + label + '">' + d + "</button>";
    }
    return '<div class="cal"><h3>' + m.toLocaleDateString("id-ID", { month: "long", year: "numeric" }) +
      '</h3><div class="cal-grid">' + cells + "</div></div>";
  }).join("");
  const nav = $("#calNav");
  if (nav) nav.innerHTML =
    '<button type="button" class="btn btn-outline btn-sm" id="calPrev"' + (calOffset <= 0 ? " disabled" : "") + '>← Bulan ini</button>' +
    '<button type="button" class="btn btn-outline btn-sm" id="calNext"' + (calOffset >= 10 ? " disabled" : "") + '>Bulan berikutnya →</button>';
  const cp = $("#calPrev"), cn = $("#calNext");
  if (cp) cp.addEventListener("click", () => { calOffset = Math.max(0, calOffset - 2); renderCalendars(); });
  if (cn) cn.addEventListener("click", () => { calOffset = Math.min(10, calOffset + 2); renderCalendars(); });
  $$(".cal-day[data-date]").forEach((b) => b.addEventListener("click", () => {
    const iso = b.dataset.date;
    if (dateStatus(iso) === "held") toast("Tanggal ini sedang ditahan orang lain. Anda tetap bisa isi form, Farida yang mengonfirmasi urutannya.");
    $("#holdForm").elements.date.value = iso;
    $("#bookingForm").elements.date.value = iso;
    updateSummary();
    toast("Tanggal " + fmtDateID(iso) + " dipilih. Tahan 24 jam di bawah, atau langsung booking.");
    document.getElementById("hold").scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
  }));
}

/* ---------- Hold ---------- */
let holdCountdownTimer = null;
function startCountdown(el, expiresAt) {
  clearInterval(holdCountdownTimer);
  const tick = () => {
    const ms = new Date(expiresAt) - new Date();
    if (ms <= 0) { el.textContent = "Waktu tahan tanggal habis. Tahan lagi dari form, atau tanya Farida lewat WhatsApp."; clearInterval(holdCountdownTimer); return; }
    const h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000), s = Math.floor(ms % 60000 / 1000);
    el.textContent = "Sisa waktu tahan tanggal: " + h + " jam " + m + " menit " + s + " detik";
  };
  tick();
  holdCountdownTimer = setInterval(tick, 1000);
}
$("#holdForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target, btn = f.querySelector("[type=submit]");
  const body = { name: f.elements.name.value.trim(), whatsapp: f.elements.whatsapp.value.trim(),
    date: f.elements.date.value, package_name: f.elements.package_name.value };
  if (!body.name) return toast("Isi nama lengkap dulu.");
  if (!validWa(body.whatsapp)) return toast("Nomor WhatsApp belum benar. Contoh: 081234567890.");
  if (!body.date || body.date < todayISO()) return toast("Pilih tanggal acara yang belum lewat.");
  if (dateStatus(body.date) === "full") return toast("Tanggal itu sudah penuh. Pilih tanggal lain di kalender.");
  btn.disabled = true; btn.textContent = "Menahan tanggal…";
  try {
    const { data } = await post("/api/hold", body);
    if (!data.ok) throw new Error(data.error || "Tanggal belum berhasil ditahan. Coba lagi.");
    $("#holdResult").innerHTML = '<div class="result-box"><div>Tanggal <strong>' + fmtDateID(body.date) +
      '</strong> (' + esc(body.package_name) + ') sudah ditahan untuk Anda.</div>' +
      '<div class="code">' + esc(data.code) + '</div><div class="countdown" id="holdCountdown"></div>' +
      '<p>Simpan kode ini. Lanjut booking dan bayar DP sebelum waktu habis. Tanggal resmi terkunci setelah Farida mengonfirmasi DP.</p>' +
      '<div class="row-gap"><a class="btn btn-gold btn-sm" href="#booking">Lanjut Booking</a>' +
      '<button class="btn btn-outline btn-sm" type="button" id="holdWa">Kirim Kode ke WhatsApp Farida</button></div></div>';
    if (data.expires_at) startCountdown($("#holdCountdown"), data.expires_at);
    $("#holdWa").addEventListener("click", () => waLink(
      "Halo FARIDA BRIDAL, saya " + body.name + " baru menahan tanggal " + fmtDateID(body.date) +
      " untuk paket " + body.package_name + ". Kode tahan: " + data.code + ". Langkah berikutnya apa?"));
    $("#bookingForm").elements.name.value = body.name;
    $("#bookingForm").elements.whatsapp.value = body.whatsapp;
    $("#bookingForm").elements.date.value = body.date;
    refreshSite(false);
  } catch (err) {
    toast(err.message || "Belum berhasil. Coba lagi sebentar lagi.");
  } finally { btn.disabled = false; btn.textContent = "Tahan Tanggal Saya 24 Jam"; }
});

/* ---------- Booking stepper ---------- */
let bkStep = 1;
function showStep(n) {
  bkStep = Math.min(4, Math.max(1, n));
  $$("#bookingForm .step").forEach((s) => s.classList.toggle("active", Number(s.dataset.step) === bkStep));
  $$("#stepperBar li").forEach((li, i) => li.classList.toggle("active", i === bkStep - 1));
  $("#bkPrev").style.visibility = bkStep === 1 ? "hidden" : "visible";
  $("#bkNext").classList.toggle("hidden", bkStep === 4);
  $("#bkSubmit").classList.toggle("hidden", bkStep !== 4);
  if (bkStep === 4) updateSummary();
}
function bookingData() {
  const f = $("#bookingForm");
  const pkg = pkgById(f.elements.package_id.value);
  const companions = clampCompanions(f.elements.companions.value);
  const addons = selectedAddons("bk");
  const trial = f.elements.trial.checked;
  const r = calcEstimate(pkg, companions, addons, trial);
  return { f, pkg, companions, addons, trial, estimate: r.estimate, dpDue: r.dpDue, credit: r.credit };
}
function updateSummary() {
  const d = bookingData(), f = d.f;
  $("#bookingSummary").innerHTML = "<table>" +
    "<tr><td>Nama</td><td>" + esc(f.elements.name.value || "-") + "</td></tr>" +
    "<tr><td>WhatsApp</td><td>" + esc(f.elements.whatsapp.value || "-") + "</td></tr>" +
    "<tr><td>Acara</td><td>" + esc(f.elements.look.value) + "</td></tr>" +
    "<tr><td>Tanggal</td><td>" + fmtDateID(f.elements.date.value) + "</td></tr>" +
    "<tr><td>Paket</td><td>" + esc(d.pkg.name) + " — " + fmtRp(d.pkg.price) + "</td></tr>" +
    "<tr><td>Pendamping makeup</td><td>" + d.companions + " orang — " + fmtRp(Math.max(0, d.companions - Number(d.pkg.included_companions || 0)) * companionPrice()) + "</td></tr>" +
    "<tr><td>Tambahan</td><td>" + (d.addons.map((a) => esc(a.name)).join(", ") || "-") + "</td></tr>" +
    "<tr><td>Trial makeup</td><td>" + (d.trial ? "Ya" + (d.credit ? " (DP berkurang " + fmtRp(d.credit) + ")" : "") : "Tidak") + "</td></tr>" +
    (f.elements.referral_code.value.trim() ? "<tr><td>Kode referral</td><td>" + esc(f.elements.referral_code.value.trim()) + "</td></tr>" : "") +
    "<tr><td><strong>Perkiraan total</strong></td><td><strong>" + fmtRp(d.estimate) + "</strong></td></tr>" +
    "<tr><td><strong>DP yang dibayar dulu</strong></td><td><strong>" + fmtRp(d.dpDue) + "</strong></td></tr></table>";
}
function validateStep(n) {
  const f = $("#bookingForm");
  if (n === 1) {
    if (!f.elements.date.value || f.elements.date.value < todayISO()) { toast("Pilih tanggal acara yang belum lewat."); return false; }
    if (dateStatus(f.elements.date.value) === "full") { toast("Tanggal itu sudah penuh. Pilih tanggal lain di kalender."); return false; }
  }
  if (n === 3) {
    if (!f.elements.name.value.trim()) { toast("Isi nama lengkap dulu."); return false; }
    if (!validWa(f.elements.whatsapp.value)) { toast("Nomor WhatsApp belum benar. Contoh: 081234567890."); return false; }
  }
  return true;
}
$("#bkNext").addEventListener("click", () => { if (validateStep(bkStep)) showStep(bkStep + 1); });
$("#bkPrev").addEventListener("click", () => showStep(bkStep - 1));
["bkPackage", "bkLook"].forEach((id) => document.getElementById(id).addEventListener("change", updateSummary));
$("#bookingForm").addEventListener("input", updateSummary);

$("#bookingForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!validateStep(1) || !validateStep(3)) return;
  const d = bookingData(), f = d.f, btn = $("#bkSubmit");
  const body = {
    name: f.elements.name.value.trim(), whatsapp: f.elements.whatsapp.value.trim(),
    date: f.elements.date.value, package_id: d.pkg.id, package_name: d.pkg.name,
    look: f.elements.look.value, companions: d.companions,
    addons: d.addons.map((a) => a.id), addon_ids: d.addons.map((a) => a.id), trial: d.trial,
    referral_code: f.elements.referral_code.value.trim(),
    notes: f.elements.notes.value.trim(), estimate: d.estimate,
  };
  btn.disabled = true; btn.textContent = "Mengirim…";
  try {
    const { data } = await post("/api/booking", body);
    if (!data.ok) throw new Error(data.error || "Booking belum terkirim. Coba lagi.");
    const estimate = data.estimate != null ? data.estimate : d.estimate;
    const dpDue = data.dp_due != null ? data.dp_due : d.dpDue;
    $("#bookingResult").innerHTML = '<div class="result-box"><div>Booking masuk, ' + esc(body.name) + ".</div>" +
      '<div class="code">' + esc(data.code) + "</div>" +
      "<div>" + esc(body.look) + " · " + fmtDateID(body.date) + " · Paket " + esc(body.package_name) + "</div>" +
      "<div>Perkiraan total " + fmtRp(estimate) + " · DP " + fmtRp(dpDue) +
      (data.trial_credit ? " (sudah dikurangi biaya trial " + fmtRp(data.trial_credit) + ")" : "") + "</div>" +
      "<p>Satu langkah lagi: kirim ringkasan ini ke WhatsApp Farida dan tanya cara bayar DP. Booking tanpa DP lepas otomatis setelah 3 hari.</p>" +
      '<button class="btn btn-gold" type="button" id="bkWaBtn">Kirim Ringkasan ke WhatsApp Farida</button></div>';
    $("#bkWaBtn").addEventListener("click", () => waLink(
      "Halo FARIDA BRIDAL, saya " + body.name + " baru booking dari website.\nKode: " + data.code +
      "\nAcara: " + body.look + "\nTanggal: " + fmtDateID(body.date) + "\nPaket: " + body.package_name +
      "\nPendamping makeup: " + body.companions + " orang\nTambahan: " + (d.addons.map((a) => a.name).join(", ") || "-") +
      "\nTrial: " + (body.trial ? "Ya" : "Tidak") +
      (body.referral_code ? "\nKode referral: " + body.referral_code : "") +
      "\nPerkiraan total: " + fmtRp(estimate) + "\nDP: " + fmtRp(dpDue) +
      (body.notes ? "\nCatatan: " + body.notes : "") + "\nMohon konfirmasi tanggal, harga final, dan cara bayar DP."));
    toast("Booking masuk. Kode Anda: " + data.code + ". Kirim ringkasannya ke WhatsApp Farida.");
    refreshSite(false);
  } catch (err) {
    toast(err.message || "Belum berhasil. Coba lagi sebentar lagi.");
  } finally { btn.disabled = false; btn.textContent = "Kirim Booking"; }
});

/* ---------- Status portal ---------- */
$("#statusForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target, btn = f.querySelector("[type=submit]");
  const code = f.elements.code.value.trim(), wa = f.elements.whatsapp.value.trim();
  if (!code) return toast("Isi kode booking atau kode tahan dulu.");
  if (!validWa(wa)) return toast("Nomor WhatsApp belum benar. Pakai nomor yang sama dengan saat booking.");
  btn.disabled = true;
  try {
    const { data } = await post("/api/status", { code, whatsapp: wa });
    if (!data.ok) throw new Error(data.error || "Kode tidak ketemu. Cek lagi kodenya dan nomor WhatsApp yang dipakai saat booking.");
    $("#statusResult").innerHTML = '<div class="result-box"><div class="code">' + esc(code) + "</div>" +
      "<div>Jenis: " + (data.type === "hold" ? "Tahan tanggal" : "Booking") + "</div>" +
      "<div>Status: <strong>" + esc(data.status || "-") + "</strong></div>" +
      "<div>Tanggal: " + fmtDateID(data.date) + " · Paket: " + esc(data.package_name || "-") + "</div>" +
      (data.estimate != null ? "<div>Perkiraan total " + fmtRp(data.estimate) + " · DP " + fmtRp(data.dp_due) + "</div>" : "") +
      (data.expires_at ? '<div class="countdown" id="statusCountdown"></div>' : "") + "</div>";
    if (data.expires_at) startCountdown($("#statusCountdown"), data.expires_at);
  } catch (err) { toast(err.message); }
  finally { btn.disabled = false; }
});

/* ---------- Kuis ---------- */
const QUIZ = [
  { q: "Acara apa yang Anda siapkan?", key: "event", options: [
    { label: "Akad nikah", sub: "Tenang dan dekat", img: px(9787664), score: { akad: 2 } },
    { label: "Resepsi", sub: "Tamu lebih banyak", img: px(10194023), score: { resepsi: 2 } },
    { label: "Adat", sub: "Busana adat keluarga", img: px(3285177), score: { adat: 2 } },
    { label: "Prewedding / wisuda", sub: "Untuk sesi foto", img: px(8857147), score: { soft: 2 } } ] },
  { q: "Anda memakai hijab?", key: "hijab", options: [
    { label: "Hijab bridal", sub: "Hijab ditata rapi", img: px(30723898), score: { hijab: 3 } },
    { label: "Non-hijab", sub: "Sanggul atau rambut bergelombang", img: px(10074791), score: { resepsi: 1, akad: 1 } } ] },
  { q: "Makeup seperti apa yang Anda mau?", key: "style", options: [
    { label: "Natural bercahaya", sub: "Tipis, kulit terlihat sehat", img: px(10258452), score: { akad: 2, soft: 1 } },
    { label: "Lembut tapi tegas", sub: "Mata dan bibir tetap terlihat", img: px(30723895), score: { hijab: 1, resepsi: 1 } },
    { label: "Tegas untuk foto", sub: "Mata dan bibir lebih berani", img: px(36501671), score: { resepsi: 2, adat: 1 } },
    { label: "Klasik adat", sub: "Mengikuti busana adat", img: px(33998901), score: { adat: 2 } } ] },
  { q: "Busana Anda warna apa?", key: "dress", options: [
    { label: "Putih / ivory", sub: "Warna pengantin klasik", img: px(12898461), score: { akad: 1, hijab: 1 } },
    { label: "Champagne / emas", sub: "Warna hangat", img: px(31888305), score: { resepsi: 1, hijab: 1 } },
    { label: "Busana adat", sub: "Dengan aksesoris adat", img: px(3285177), score: { adat: 2 } },
    { label: "Warna pastel", sub: "Warna muda", img: px(13795806), score: { soft: 2 } } ] },
];
const QUIZ_RESULTS = {
  akad: { look: "Ivory Akad", img: px(9787664), pkg: "Essential", desc: "Riasan bersih dan lembut untuk akad, enak dilihat dari dekat dan di foto." },
  hijab: { look: "Hijab Champagne", img: px(30723895), pkg: "Signature", desc: "Hijab ditata rapi dengan riasan warna champagne lembut, untuk akad sampai resepsi." },
  resepsi: { look: "Royal Resepsi", img: px(10194023), pkg: "Signature", desc: "Riasan lebih tegas supaya wajah tetap jelas di lampu resepsi dan foto tamu." },
  adat: { look: "Adat Heritage", img: px(36501671), pkg: "Royal", desc: "Riasan dan aksesoris diselaraskan dengan busana adat Anda." },
  soft: { look: "Soft Atelier", img: px(8857147), pkg: "Essential", desc: "Riasan lembut untuk prewedding atau wisuda, enak di foto dari dekat." },
};
let quizStep = 0, quizAnswers = [], quizScores = {};
function renderQuiz() {
  const box = $("#quizBox");
  if (quizStep >= QUIZ.length) return renderQuizResult();
  const step = QUIZ[quizStep];
  box.innerHTML = '<div class="quiz-progress"><i style="width:' + (quizStep / QUIZ.length * 100) + '%"></i></div>' +
    '<p class="eyebrow light">Pertanyaan ' + (quizStep + 1) + " dari " + QUIZ.length + "</p><h3>" + esc(step.q) + "</h3>" +
    '<div class="quiz-options">' + step.options.map((o, i) =>
      '<button type="button" class="quiz-opt" data-opt="' + i + '"><img src="' + o.img + '" alt="' + esc(o.label) + '" loading="lazy">' +
      "<span>" + esc(o.label) + "</span><small>" + esc(o.sub) + "</small></button>").join("") + "</div>" +
    (quizStep > 0 ? '<button type="button" class="btn btn-ghost" id="quizBack">← Kembali</button>' : "");
  $$(".quiz-opt", box).forEach((b) => b.addEventListener("click", () => {
    const o = step.options[Number(b.dataset.opt)];
    quizAnswers[quizStep] = o.label;
    Object.entries(o.score).forEach(([k, v]) => { quizScores[k] = (quizScores[k] || 0) + v; });
    quizStep++; renderQuiz();
  }));
  const back = $("#quizBack");
  if (back) back.addEventListener("click", () => {
    quizStep--;
    const prev = QUIZ[quizStep].options.find((o) => o.label === quizAnswers[quizStep]);
    if (prev) Object.entries(prev.score).forEach(([k, v]) => { quizScores[k] -= v; });
    renderQuiz();
  });
}
function quizWinner() {
  return Object.entries(quizScores).sort((a, b) => b[1] - a[1])[0]?.[0] || "hijab";
}
function renderQuizResult() {
  const r = QUIZ_RESULTS[quizWinner()];
  const pkg = activePackages().find((p) => p.name.toLowerCase() === r.pkg.toLowerCase()) || activePackages()[0];
  const summary = "Hasil Kuis Look: " + quizAnswers.join(" · ") + " → Look yang disarankan: " + r.look + ", paket " + (pkg ? pkg.name : r.pkg);
  $("#quizBox").innerHTML = '<div class="quiz-result"><div class="quiz-progress"><i style="width:100%"></i></div>' +
    '<p class="eyebrow light">Hasil kuis Anda</p><h3>' + esc(r.look) + "</h3>" +
    '<img src="' + r.img + '" alt="Rekomendasi look ' + esc(r.look) + '">' +
    "<p>" + esc(r.desc) + "</p><p>Paket yang disarankan: <strong>" + esc(pkg ? pkg.name : r.pkg) + "</strong>" +
    (pkg ? " — " + fmtRp(pkg.price) : "") + "</p>" +
    '<form id="quizLeadForm" class="form-grid"><label>Nama Anda (boleh kosong)<input name="name" autocomplete="name" placeholder="Nama Anda"></label>' +
    '<label>WhatsApp Anda (boleh kosong)<input name="whatsapp" inputmode="tel" placeholder="08xxxxxxxxxx"></label>' +
    '<label class="full">Kode referral dari sahabat (bila ada)<input name="referral_code" placeholder="Contoh: FARIDA-XXXX"></label></form>' +
    '<div class="row-gap" style="margin-top:16px">' +
    '<button class="btn btn-gold" type="button" id="quizWa">Kirim Hasil ke WhatsApp Farida</button>' +
    '<button class="btn btn-outline" type="button" id="quizBook" style="color:#fbf3e6">Booking dengan Look Ini</button>' +
    '<button class="btn btn-outline" type="button" id="quizShare" style="color:#fbf3e6">Bagikan Hasil</button>' +
    '<button class="btn btn-ghost" type="button" id="quizAgain">Ulangi Kuis</button></div></div>';
  const leadBody = () => {
    const f = $("#quizLeadForm");
    return { name: f.elements.name.value.trim(), whatsapp: f.elements.whatsapp.value.trim(),
      source: "kuis", context: summary, referral_code: f.elements.referral_code.value.trim() };
  };
  const saveLead = async () => {
    const b = leadBody();
    if (b.whatsapp && !validWa(b.whatsapp)) { toast("Nomor WhatsApp belum benar. Contoh: 081234567890."); return null; }
    if (b.name && b.whatsapp) { try { await post("/api/lead", b); } catch (_) { /* tetap lanjut */ } }
    return b;
  };
  $("#quizWa").addEventListener("click", async () => {
    const b = await saveLead(); if (!b) return;
    waLink("Halo FARIDA BRIDAL, hasil Kuis Look saya: " + r.look + " dengan paket " + (pkg ? pkg.name : r.pkg) +
      ".\nJawaban saya: " + quizAnswers.join(", ") + (b.name ? "\nNama: " + b.name : "") +
      (b.referral_code ? "\nKode referral: " + b.referral_code : "") + "\nTanggal acara saya: . Mohon info tanggal dan harga final.");
  });
  $("#quizBook").addEventListener("click", async () => {
    const b = await saveLead(); if (!b) return;
    if (pkg) { $("#bkPackage").value = pkg.id; $("#estPackage").value = pkg.id; }
    if (b.name) $("#bookingForm").elements.name.value = b.name;
    if (b.whatsapp) $("#bookingForm").elements.whatsapp.value = b.whatsapp;
    if (b.referral_code) $("#bookingForm").elements.referral_code.value = b.referral_code;
    $("#bookingForm").elements.notes.value = summary;
    updateEstimate(); updateSummary();
    document.getElementById("booking").scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
  });
  $("#quizShare").addEventListener("click", async () => {
    const text = "Hasil Kuis Look FARIDA BRIDAL saya: " + r.look + " + paket " + (pkg ? pkg.name : r.pkg) + ". " + r.desc + " Coba kuisnya di " + location.origin + "/#kuis";
    try {
      if (navigator.share) await navigator.share({ title: "FARIDA BRIDAL", text, url: location.origin + "/#kuis" });
      else { await navigator.clipboard.writeText(text); toast("Hasil kuis tersalin. Tempel di chat untuk membagikannya."); }
    } catch (_) { /* pengguna membatalkan */ }
  });
  $("#quizAgain").addEventListener("click", () => { quizStep = 0; quizAnswers = []; quizScores = {}; renderQuiz(); });
}

/* ---------- Testimoni & FAQ ---------- */
function renderTestimonials() {
  $("#testimonialNote").style.display = usingExample.testimonials ? "" : "none";
  $("#testimonialsGrid").innerHTML = state.testimonials.filter((t) => t.active !== false).map((t) =>
    '<article class="testi reveal"><div class="stars" aria-label="Testimoni contoh">CONTOH</div><p>“' + esc(t.text) + '”</p>' +
    "<footer><strong>" + esc(t.name) + "</strong>" + (t.event ? " · " + esc(t.event) : "") + "</footer></article>").join("");
}
function renderFaqs() {
  $("#faqList").innerHTML = state.faqs.filter((f) => f.active !== false).map((f) =>
    '<div class="faq-item"><button type="button" class="faq-q" aria-expanded="false">' + esc(f.q) +
    '<span class="faq-arrow">+</span></button><div class="faq-a"><p>' + esc(f.a) + "</p></div></div>").join("");
  $$(".faq-q").forEach((b) => b.addEventListener("click", () => {
    const item = b.parentElement, open = item.classList.contains("open");
    $$(".faq-item").forEach((i) => { i.classList.remove("open"); $(".faq-q", i).setAttribute("aria-expanded", "false"); });
    if (!open) { item.classList.add("open"); b.setAttribute("aria-expanded", "true"); }
  }));
}

/* ---------- Animasi ---------- */
let animationsStarted = false, revealObserver = null;
function observeReveals() {
  const els = $$(".reveal:not(.in)");
  if (reducedMotion || !("IntersectionObserver" in window)) { els.forEach((el) => el.classList.add("in")); return; }
  if (!revealObserver) revealObserver = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); revealObserver.unobserve(e.target); }
  }), { threshold: 0.1 });
  els.forEach((el) => revealObserver.observe(el));
}
function loadScript(src) {
  return new Promise((resolve) => {
    const el = document.createElement("script");
    el.src = src; el.onload = () => resolve(true); el.onerror = () => resolve(false);
    document.head.appendChild(el);
    setTimeout(() => resolve(false), 4000);
  });
}
async function initAnimations() {
  observeReveals();
  if (animationsStarted) return; animationsStarted = true;
  if (reducedMotion) return;
  // CDN animasi dimuat SETELAH handler inti terpasang; kegagalan CDN tidak memblokir ketukan.
  if (!window.gsap) {
    await loadScript("https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js");
    if (window.gsap) await loadScript("https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js");
    await loadScript("https://cdn.jsdelivr.net/npm/lenis@1.1.14/dist/lenis.min.js");
  }
  if (window.gsap && window.ScrollTrigger) {
    try {
      gsap.registerPlugin(ScrollTrigger);
      gsap.to(".hero-outline", { yPercent: 18, ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
      gsap.to(".arch-frame img", { scale: 1.06, ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    } catch (_) { /* reveal tetap via IntersectionObserver */ }
  }
  // Lenis hanya desktop pointer halus
  if (window.Lenis && window.matchMedia("(pointer:fine)").matches && window.innerWidth > 900) {
    try {
      const lenis = new Lenis({ duration: 1.1, smoothWheel: true });
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    } catch (_) { /* abaikan */ }
  }
}

/* ---------- Curtain ---------- */
(function curtain() {
  const c = $("#curtain");
  if (!c) return;
  const close = () => { c.classList.add("gone"); c.style.pointerEvents = "none"; setTimeout(() => c.remove(), 800); };
  c.addEventListener("pointerdown", close);
  c.addEventListener("click", close);
  c.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") close(); });
  setTimeout(close, 1000);
})();

/* ---------- Muat data situs ---------- */
let firstRender = true;
function renderAll() {
  renderSettings(); renderMarquee(); renderLooks(); renderPortfolio();
  renderPackages(); fillPackageSelects(); updateEstimate();
  renderCalendars(); renderTestimonials(); renderFaqs();
  if (firstRender) { renderQuiz(); showStep(1); firstRender = false; }
  updateSummary(); observeReveals();
}
async function refreshSite(rerenderAll) {
  try {
    const { data } = await api("/api/site");
    if (!data || !data.ok) return;
    if (data.settings) state.settings = Object.assign({}, DEFAULTS.settings, data.settings);
    if (Array.isArray(data.packages)) { state.packages = data.packages;
      usingExample.packages = data.packages.some((x) => /contoh/i.test(x.desc || "")); }
    if (Array.isArray(data.addons)) state.addons = data.addons;
    if (Array.isArray(data.portfolio)) { state.portfolio = data.portfolio;
      usingExample.portfolio = data.portfolio.some((x) => /contoh/i.test(x.title || "") || /pexels\.com/.test(x.img || "")); }
    if (Array.isArray(data.testimonials)) { state.testimonials = data.testimonials;
      usingExample.testimonials = data.testimonials.some((x) => /contoh/i.test((x.name || "") + (x.event || ""))); }
    if (Array.isArray(data.faqs)) state.faqs = data.faqs;
    if (data.availability) state.availability = data.availability;
    if (rerenderAll) { renderAll(); initAnimations(); }
    else { renderSettings(); renderCalendars(); }
  } catch (_) { /* data contoh tetap tampil */ }
}

/* ============================================================
   ADMIN
============================================================ */
let adminCsrf = "", adminData = null, adminTab = "dashboard";
const BOOKING_STATUSES = ["Baru", "Konsultasi", "DP", "Trial", "Lunas", "Selesai", "Batal"];
const LEAD_STATUSES = ["Baru", "Dihubungi", "Trial", "DP", "Lunas", "Selesai", "Batal"];
const ADMIN_TABS = [["dashboard", "Ringkasan"], ["lead", "Calon Klien"], ["booking", "Booking"], ["hold", "Tahan Tanggal"],
  ["kalender", "Kalender"], ["konten", "Konten"], ["pengaturan", "Pengaturan"]];

$("#adminBack").addEventListener("click", () => { $("#adminPanel").classList.add("hidden"); document.body.style.overflow = ""; });
$("#adminLogout").addEventListener("click", async () => {
  try { await post("/api/admin/logout", {}, adminCsrf); } catch (_) { /* abaikan */ }
  adminCsrf = ""; adminData = null;
  $("#adminApp").classList.add("hidden");
  renderAdminAuth(false);
  toast("Sudah keluar dari panel admin.");
});

async function openAdmin() {
  const curtainEl = $("#curtain");
  if (curtainEl) curtainEl.remove();
  $("#adminPanel").classList.remove("hidden");
  document.body.style.overflow = "hidden";
  $("#adminPanel").scrollTop = 0;
  $("#adminAuth").innerHTML = '<div class="admin-auth"><p class="muted">Memeriksa login…</p></div>';
  try {
    const { data } = await api("/api/admin/me");
    if (data && data.authenticated) {
      adminCsrf = data.csrf || "";
      await loadAdminData();
    } else {
      renderAdminAuth(!!(data && data.needs_setup));
    }
  } catch (_) {
    $("#adminAuth").innerHTML = '<div class="admin-auth"><h3>Panel Admin</h3><p class="muted">Server tidak terhubung. Cek internet, lalu coba lagi.</p>' +
      '<button class="btn btn-outline" type="button" onclick="document.getElementById(\'adminPanel\').classList.add(\'hidden\');document.body.style.overflow=\'\'">Kembali</button></div>';
  }
}
function renderAdminAuth(needsSetup) {
  $("#adminApp").classList.add("hidden");
  $("#adminAuth").innerHTML = '<div class="admin-auth"><div class="seal seal-lg"><span>FB</span></div>' +
    '<p class="script" style="font-size:2.6rem">Farida</p><h3>' + (needsSetup ? "Buat Password Admin" : "Masuk Panel Admin") + "</h3>" +
    "<p class=\"muted\">" + (needsSetup
      ? "Ini login pertama. Buat password minimal 10 karakter dan simpan di tempat aman. Password ini tidak tampil lagi."
      : "Masukkan password admin FARIDA BRIDAL.") + "</p>" +
    '<form id="adminAuthForm"><label>Password<input type="password" name="password" required autocomplete="' +
    (needsSetup ? "new-password" : "current-password") + '" minlength="10" placeholder="' + (needsSetup ? "Minimal 10 karakter" : "Password admin Anda") + '"></label>' +
    (needsSetup ? '<label>Ulangi password<input type="password" name="password2" required autocomplete="new-password" placeholder="Ketik ulang password"></label>' : "") +
    '<button class="btn btn-gold" type="submit">' + (needsSetup ? "Simpan & Masuk" : "Masuk") + "</button>" +
    '<button class="btn btn-ghost" type="button" id="adminAuthBack">Kembali ke Website</button></form></div>';
  $("#adminAuthBack").addEventListener("click", () => { $("#adminPanel").classList.add("hidden"); document.body.style.overflow = ""; });
  $("#adminAuthForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target, btn = f.querySelector("[type=submit]");
    const pw = f.elements.password.value;
    if (pw.length < 10) return toast("Password minimal 10 karakter.");
    if (needsSetup && pw !== f.elements.password2.value) return toast("Password ulangan tidak sama. Ketik ulang yang sama persis.");
    btn.disabled = true;
    try {
      const { data } = await post(needsSetup ? "/api/admin/setup" : "/api/admin/login", { password: pw });
      if (!data.ok) throw new Error(data.error || "Belum bisa masuk. Cek password, lalu coba lagi.");
      adminCsrf = data.csrf || "";
      toast(needsSetup ? "Password tersimpan. Anda sudah masuk." : "Anda sudah masuk panel admin.");
      await loadAdminData();
    } catch (err) { toast(err.message); }
    finally { btn.disabled = false; }
  });
}
async function loadAdminData() {
  const { data } = await api("/api/admin/data");
  if (!data || !data.ok) { renderAdminAuth(false); toast("Login sudah berakhir. Masuk lagi dengan password admin."); return; }
  adminData = data;
  $("#adminAuth").innerHTML = "";
  $("#adminApp").classList.remove("hidden");
  renderAdminTabs();
  renderAdminTab();
}
function renderAdminTabs() {
  $("#adminTabs").innerHTML = ADMIN_TABS.map(([id, label]) =>
    '<button type="button" class="admin-tab' + (id === adminTab ? " active" : "") + '" data-tab="' + id + '">' + label + "</button>").join("");
  $$(".admin-tab").forEach((b) => b.addEventListener("click", () => { adminTab = b.dataset.tab; renderAdminTabs(); renderAdminTab(); }));
}
async function adminPost(path, body, successMsg) {
  const { data } = await post(path, body, adminCsrf);
  if (!data.ok) throw new Error(data.error || "Belum tersimpan. Coba lagi.");
  if (successMsg) toast(successMsg);
  await loadAdminData();
  refreshSite(true);
  return data;
}
function waToLead(lead, text) {
  const num = digits(lead.whatsapp);
  if (!num) return toast("Nomor WhatsApp calon klien ini kosong.");
  window.open("https://wa.me/" + (num.startsWith("0") ? "62" + num.slice(1) : num) + "?text=" + encodeURIComponent(text), "_blank", "noopener");
}

function renderAdminTab() {
  const c = $("#adminContent"), d = adminData;
  if (!d) return;
  if (adminTab === "dashboard") {
    const leads = d.leads || [], bookings = d.bookings || [], holds = d.holds || [];
    const newLeads = leads.filter((l) => l.status === "Baru").length;
    const activeHolds = holds.filter((h) => h.status === "active" && Number(h.expires_at) > Date.now()).length;
    const revenue = bookings.filter((b) => b.status !== "Batal")
      .reduce((s, b) => s + Math.max(Number(b.dp_paid || 0),
        (b.status === "Lunas" || b.status === "Selesai") ? Number(b.estimate || 0) : 0), 0);
    const today = todayISO();
    const followToday = leads.filter((l) => l.follow_up_at && String(l.follow_up_at).slice(0, 10) <= today &&
      !["Lunas", "Selesai", "Batal"].includes(l.status)).length;
    const maxPipe = Math.max(1, ...LEAD_STATUSES.map((s) => leads.filter((l) => l.status === s).length));
    const st = d.settings || {};
    const samplePhotos = (d.portfolio || []).some((x) => /contoh/i.test(x.title || "") || /pexels\.com/.test(x.img || ""));
    const checklist = [
      ["Password admin sudah dibuat", true],
      ["WhatsApp Farida terisi (tab Pengaturan)", !!digits(st.whatsapp)],
      ["Instagram terisi (tab Pengaturan, boleh menyusul)", !!st.instagram],
      ["Area layanan terisi (tab Pengaturan)", !!st.area && !/dapat diatur/i.test(st.area)],
      ["Foto portofolio sudah foto asli, bukan contoh (tab Konten)", !samplePhotos && (d.portfolio || []).length > 0],
      ["Harga paket sudah harga asli, kata contoh dihapus (tab Konten)", !(d.packages || []).some((x) => /contoh/i.test(x.desc || ""))],
      ["Testimoni sudah kata pengantin asli, bukan contoh (tab Konten)", (d.testimonials || []).length > 0 && !(d.testimonials || []).some((x) => /contoh/i.test((x.name || "") + " " + (x.text || "") + " " + (x.event || "")))],
    ];
    const readyCount = checklist.filter((x) => x[1]).length;
    c.innerHTML =
      '<div class="panel launch-check"><h3>Sebelum link disebar — ' + readyCount + "/" + checklist.length + "</h3>" +
      checklist.map((x) => '<div class="check-row ' + (x[1] ? "done" : "todo") + '"><span>' + (x[1] ? "✓" : "○") + "</span>" + x[0] + "</div>").join("") +
      (readyCount < checklist.length ? '<p class="muted">Yang belum tercentang masih contoh atau kosong. Selesaikan dulu sebelum link disebar.</p>' : '<p class="muted">Semua tercentang. Link siap disebar.</p>') + "</div>" +
      (!digits(st.whatsapp) ? '<div class="warn-box">WhatsApp Farida belum terisi. Tombol WhatsApp di website hanya mengantar pengunjung ke form booking. Isi nomornya di tab Pengaturan.</div>' : "") +
      '<div class="kpi-grid">' +
      '<div class="kpi"><b>' + newLeads + "</b><span>Calon klien baru</span></div>" +
      '<div class="kpi"><b>' + activeHolds + "</b><span>Tanggal sedang ditahan</span></div>" +
      '<div class="kpi"><b>' + bookings.length + "</b><span>Total booking</span></div>" +
      '<div class="kpi"><b>' + fmtRp(revenue) + "</b><span>Uang DP / lunas masuk</span></div>" +
      '<div class="kpi"><b>' + followToday + "</b><span>Perlu dihubungi hari ini</span></div></div>" +
      '<div class="panel"><h3>Calon klien per tahap</h3>' +
      LEAD_STATUSES.map((s) => {
        const n = leads.filter((l) => l.status === s).length;
        return '<div class="pipeline-row"><span>' + s + '</span><div class="pipeline-bar"><i style="width:' +
          (n / maxPipe * 100) + '%"></i></div><strong>' + n + "</strong></div>";
      }).join("") + "</div>" +
      '<div class="panel"><h3>Booking Terdekat</h3>' +
      (bookings.filter((b) => b.date >= today && b.status !== "Batal").sort((a, b) => String(a.date).localeCompare(String(b.date))).slice(0, 5)
        .map((b) => '<div class="admin-card"><h4>' + esc(b.name) + '</h4><div class="admin-meta">' + fmtDateID(b.date) +
          " · " + esc(b.package_name || "") + ' · <span class="badge">' + esc(b.status) + "</span></div></div>").join("") ||
        '<p class="muted">Belum ada booking tanggal mendatang.</p>') + "</div>";
  }

  if (adminTab === "lead") {
    c.innerHTML = '<div class="panel"><h3>Calon Klien</h3>' + ((d.leads || []).length ? (d.leads || []).map((l) =>
      '<div class="admin-card"><h4>' + esc(l.name || "(Nama kosong)") + ' <span class="badge">' + esc(l.status || "Baru") + "</span></h4>" +
      '<div class="admin-meta">' + esc(l.whatsapp || "-") + " · Masuk dari: " + esc(l.source || "-") +
      (l.referral_code ? " · Referral: " + esc(l.referral_code) : "") +
      (l.created_at ? " · " + esc(String(l.created_at).slice(0, 10)) : "") + "</div>" +
      (l.context ? "<p>" + esc(l.context) + "</p>" : "") +
      '<form class="admin-form" data-lead-form="' + esc(l.id) + '">' +
      '<label>Status<select name="status">' + LEAD_STATUSES.map((s) =>
        '<option' + (s === l.status ? " selected" : "") + ">" + s + "</option>").join("") + "</select></label>" +
      '<label>Tanggal hubungi lagi<input type="date" name="follow_up_at" value="' + esc(String(l.follow_up_at || "").slice(0, 10)) + '"></label>' +
      '<label>Catatan<input name="notes" value="' + esc(l.notes || "") + '" placeholder="Catatan admin"></label>' +
      '<div class="full row-gap"><button class="btn btn-gold btn-sm" type="submit">Simpan</button>' +
      '<button class="btn btn-outline btn-sm" type="button" data-fu="h1">Kirim WA Besok (H+1)</button>' +
      '<button class="btn btn-outline btn-sm" type="button" data-fu="h7">Kirim WA Seminggu Lagi (H+7)</button></div></form></div>'
    ).join("") : '<p class="muted">Belum ada calon klien. Nama masuk dari hasil kuis yang diisi nama dan WhatsApp.</p>') + "</div>";
    $$("[data-lead-form]").forEach((form) => {
      const lead = (d.leads || []).find((l) => String(l.id) === form.dataset.leadForm);
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        try { await adminPost("/api/admin/lead", { id: lead.id, status: form.elements.status.value,
          follow_up_at: form.elements.follow_up_at.value, notes: form.elements.notes.value }, "Data calon klien tersimpan."); }
        catch (err) { toast(err.message); }
      });
      $$("[data-fu]", form).forEach((b) => b.addEventListener("click", () => {
        const name = lead.name || "Kak";
        const text = b.dataset.fu === "h1"
          ? "Halo " + name + ", ini Farida dari FARIDA BRIDAL. Terima kasih sudah mengisi kuis look di website. Tanggal acara Kakak kapan? Saya cek dulu kosong atau tidak, lalu saya kirim harga finalnya."
          : "Halo " + name + ", ini Farida dari FARIDA BRIDAL. Saya menanyakan lagi soal makeup pengantin Kakak. Bila tanggalnya sudah ada, saya bisa tahan 24 jam tanpa DP dulu, atau kita jadwalkan trial makeup. Tanggalnya kapan ya?";
        waToLead(lead, text);
      }));
    });
  }

  if (adminTab === "booking") {
    c.innerHTML = '<div class="panel"><h3>Booking</h3>' + ((d.bookings || []).length ? (d.bookings || []).map((b) =>
      '<div class="admin-card"><h4>' + esc(b.name) + ' <span class="badge">' + esc(b.status || "Baru") + "</span></h4>" +
      '<div class="admin-meta">Kode ' + esc(b.code || "-") + " · " + esc(b.whatsapp || "") + " · " + fmtDateID(b.date) +
      " · " + esc(b.look || "") + " · Paket " + esc(b.package_name || "") + "</div>" +
      '<div class="admin-meta">Pendamping ' + (b.companions || 0) + " · Trial " + (b.trial ? "ya" : "tidak") +
      (b.referral_code ? " · Referral " + esc(b.referral_code) : "") +
      " · Perkiraan total " + fmtRp(b.estimate) + " · DP yang harus masuk " + fmtRp(b.dp_due) + "</div>" +
      (b.notes ? "<p>" + esc(b.notes) + "</p>" : "") +
      '<form class="admin-form" data-booking-form="' + esc(b.id) + '">' +
      '<label>Status<select name="status">' + BOOKING_STATUSES.map((s) =>
        '<option' + (s === b.status ? " selected" : "") + ">" + s + "</option>").join("") + "</select></label>" +
      '<label>DP dibayar (Rp)<input type="number" name="dp_paid" min="0" value="' + Number(b.dp_paid || 0) + '"></label>' +
      '<label>Catatan<input name="notes" value="' + esc(b.admin_notes || "") + '"></label>' +
      '<div class="full row-gap"><button class="btn btn-gold btn-sm" type="submit">Simpan</button>' +
      '<button class="btn btn-outline btn-sm" type="button" data-bk-wa>Chat WhatsApp Klien</button></div></form></div>'
    ).join("") : '<p class="muted">Belum ada booking masuk.</p>') + "</div>";
    $$("[data-booking-form]").forEach((form) => {
      const bk = (d.bookings || []).find((b) => String(b.id) === form.dataset.bookingForm);
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        try { await adminPost("/api/admin/booking", { id: bk.id, status: form.elements.status.value,
          dp_paid: Number(form.elements.dp_paid.value || 0), notes: form.elements.notes.value }, "Booking tersimpan."); }
        catch (err) { toast(err.message); }
      });
      $("[data-bk-wa]", form).addEventListener("click", () => waToLead(bk,
        "Halo " + bk.name + ", ini Farida dari FARIDA BRIDAL soal booking " + (bk.code || "") + " tanggal " +
        fmtDateID(bk.date) + " paket " + (bk.package_name || "") + ". Statusnya sekarang: " + (bk.status || "Baru") + ". Ada yang ingin Kakak tanyakan?"));
    });
  }

  if (adminTab === "hold") {
    c.innerHTML = '<div class="panel"><h3>Tanggal yang Ditahan</h3>' + ((d.holds || []).length ? (d.holds || []).map((h) =>
      '<div class="admin-card"><h4>' + esc(h.name) + ' <span class="badge">' + esc(h.status || "Aktif") + "</span></h4>" +
      '<div class="admin-meta">Kode ' + esc(h.code || "-") + " · " + esc(h.whatsapp || "") + " · " + fmtDateID(h.date) +
      " · Paket " + esc(h.package_name || "-") + "</div>" +
      (h.expires_at ? '<div class="countdown" data-hold-countdown="' + esc(h.expires_at) + '"></div>' : "") +
      '<div class="row-gap" style="margin-top:12px">' +
      '<button class="btn btn-outline btn-sm" type="button" data-hold-action="extend" data-id="' + esc(h.id) + '">Tambah 24 Jam</button>' +
      '<button class="btn btn-gold btn-sm" type="button" data-hold-action="convert" data-id="' + esc(h.id) + '">Jadikan Booking</button>' +
      '<button class="btn btn-danger btn-sm" type="button" data-hold-action="release" data-id="' + esc(h.id) + '">Lepas Tanggal</button>' +
      '<button class="btn btn-outline btn-sm" type="button" data-hold-wa="' + esc(h.id) + '">WhatsApp Klien</button></div></div>'
    ).join("") : '<p class="muted">Belum ada tanggal yang ditahan.</p>') + "</div>";
    $$("[data-hold-countdown]").forEach((el) => {
      const tick = () => {
        const ms = Number(el.dataset.holdCountdown) - Date.now();
        el.textContent = ms <= 0 ? "Waktu tahan sudah habis"
           : "Habis dalam " + Math.floor(ms / 3600000) + " jam " + Math.floor(ms % 3600000 / 60000) + " menit";
      };
      tick(); setInterval(tick, 60000);
    });
    $$("[data-hold-wa]").forEach((b) => b.addEventListener("click", () => {
      const h = (d.holds || []).find((x) => String(x.id) === b.dataset.holdWa);
      if (h) waToLead(h, "Halo " + h.name + ", ini Farida dari FARIDA BRIDAL. Tanggal " + fmtDateID(h.date) +
        " sedang saya tahan untuk Kakak (kode " + (h.code || "") + "). Supaya tanggalnya resmi terkunci, lanjut booking dan DP ya. Saya kirim cara bayarnya di sini.");
    }));
    $$("[data-hold-action]").forEach((b) => b.addEventListener("click", async () => {
      const labels = { extend: "Waktu tahan ditambah 24 jam.", convert: "Sudah dijadikan booking.", release: "Tanggal sudah dilepas." };
      if (b.dataset.holdAction === "release" && !confirm("Lepas tanggal ini? Tanggalnya jadi kosong lagi untuk orang lain.")) return;
      if (b.dataset.holdAction === "convert" && !confirm("Jadikan tahan tanggal ini booking? Tanggalnya terkunci untuk klien ini.")) return;
      b.disabled = true;
      try { await adminPost("/api/admin/hold", { id: b.dataset.id, action: b.dataset.holdAction }, labels[b.dataset.holdAction]); }
      catch (err) { toast(err.message); b.disabled = false; }
    }));
  }

  if (adminTab === "kalender") {
    c.innerHTML = '<div class="panel"><h3>Blokir Tanggal</h3>' +
      '<p class="muted">Tanggal yang diblokir tampil “Penuh” di website dan tidak bisa dipilih pengunjung.</p>' +
      '<form class="admin-form" id="blockedForm"><label>Tanggal<input type="date" name="date" required></label>' +
      '<label>Catatan<input name="note" placeholder="Contoh: Libur, acara keluarga"></label>' +
      '<div><button class="btn btn-gold btn-sm" type="submit" style="margin-top:24px">Blokir Tanggal</button></div></form>' +
      '<div style="margin-top:20px">' + ((d.blocked || []).length ? (d.blocked || []).map((b) =>
        '<div class="admin-card"><h4>' + fmtDateID(b.date) + '</h4><div class="admin-meta">' + esc(b.note || "-") + "</div>" +
        '<button class="btn btn-danger btn-sm" type="button" data-del-blocked="' + esc(b.id) + '">Hapus Blokir</button></div>').join("")
        : '<p class="muted">Tidak ada tanggal yang diblokir.</p>') + "</div></div>";
    $("#blockedForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      try { await adminPost("/api/admin/save", { entity: "blocked", item: { date: f.elements.date.value, note: f.elements.note.value } }, "Tanggal diblokir. Di website tampil Penuh."); }
      catch (err) { toast(err.message); }
    });
    $$("[data-del-blocked]").forEach((b) => b.addEventListener("click", async () => {
      if (!confirm("Buka blokir tanggal ini? Tanggalnya tampil tersedia lagi di website.")) return;
      try { await adminPost("/api/admin/delete", { entity: "blocked", id: b.dataset.delBlocked }, "Blokir dibuka. Tanggal tampil tersedia lagi."); }
      catch (err) { toast(err.message); }
    }));
  }

  if (adminTab === "konten") renderAdminContent(c, d);
  if (adminTab === "pengaturan") renderAdminSettings(c, d);
}

/* ---------- Admin: konten CRUD ---------- */
const ENTITY_DEFS = [
  { entity: "package", title: "Paket", listKey: "packages", fields: [
    ["name", "Nama paket", "text"], ["price", "Harga (Rp)", "number"], ["desc", "Keterangan paket (tulis kata contoh bila harga belum asli)", "text"],
    ["features", "Fitur (satu per baris)", "lines"], ["included_companions", "Pendamping makeup yang sudah termasuk paket (orang)", "number"], ["sort", "Urutan", "number"],
    ["featured", "Tandai sebagai pilihan Farida", "check"], ["active", "Aktif", "check"] ] },
  { entity: "addon", title: "Tambahan (Add-on)", listKey: "addons", fields: [
    ["name", "Nama tambahan", "text"], ["price", "Harga (Rp)", "number"], ["active", "Aktif", "check"] ] },
  { entity: "portfolio", title: "Portofolio", listKey: "portfolio", fields: [
    ["title", "Judul", "text"], ["category", "Kategori", "category"], ["img", "URL foto", "image"],
    ["sort", "Urutan", "number"], ["active", "Aktif", "check"] ] },
  { entity: "testimonial", title: "Testimoni", listKey: "testimonials", fields: [
    ["name", "Nama pengantin asli", "text"], ["event", "Acara", "text"], ["text", "Kata pengantin (tulis contoh bila belum asli)", "textarea"], ["active", "Aktif", "check"] ] },
  { entity: "faq", title: "FAQ", listKey: "faqs", fields: [
    ["q", "Pertanyaan", "text"], ["a", "Jawaban", "textarea"], ["active", "Aktif", "check"] ] },
  { entity: "referral", title: "Referral Bridal Circle", listKey: "referrals", fields: [
    ["code", "Kode", "text"], ["name", "Nama pemilik", "text"], ["type", "Tipe", "text"], ["active", "Aktif", "check"] ] },
];
function fieldHtml([key, label, type], item) {
  const v = item ? item[key] : "";
  if (type === "check") return '<label class="check"><input type="checkbox" name="' + key + '"' +
    ((v === true || v === 1 || v === "1") ? " checked" : "") + "> " + label + "</label>";
  if (type === "lines") return '<label class="full">' + label + '<textarea name="' + key + '" rows="4">' +
    esc(Array.isArray(v) ? v.join("\n") : v || "") + "</textarea></label>";
  if (type === "textarea") return '<label class="full">' + label + '<textarea name="' + key + '" rows="3">' + esc(v || "") + "</textarea></label>";
  if (type === "category") return "<label>" + label + '<select name="' + key + '">' +
    PF_CATS.slice(1).map((cat) => '<option' + (cat === v ? " selected" : "") + ">" + cat + "</option>").join("") + "</select></label>";
  if (type === "image") return '<label class="full">' + label + '<input name="' + key + '" value="' + esc(v || "") + '" placeholder="https://…">' +
    '<span class="upload-box"><span class="upload-preview' + (v ? " has-photo" : "") + '">' +
    (v ? '<img src="' + esc(v) + '" alt="Pratinjau foto">' : '<span class="upload-placeholder">Belum ada foto</span>') + "</span>" +
    '<span class="upload-meta"><input type="file" accept="image/jpeg,image/png,image/webp" data-upload-for="' + key + '">' +
    '<small class="muted">Foto terbaik: tegak 4:5, lebar minimal 1080px, JPG/PNG/WebP. Foto diperkecil otomatis supaya website tetap cepat. Setelah unggah, klik Simpan.</small>' +
    '<span class="upload-progress" aria-hidden="true"><i></i></span>' +
    '<small class="upload-status" role="status"></small></span></span></label>';
  return "<label>" + label + '<input name="' + key + '" type="' + type + '" value="' + esc(v == null ? "" : v) + '"></label>';
}
function renderAdminContent(c, d) {
  c.innerHTML = ENTITY_DEFS.map((def) => {
    const items = d[def.listKey] || [];
    return '<div class="panel"><h3>' + def.title + "</h3>" +
      items.map((item) =>
        '<div class="admin-card"><h4>' + esc(item.name || item.title || item.q || item.code || "(Judul kosong)") +
        (def.entity === "referral" ? ' <span class="badge">Calon klien ' + (item.lead_count || 0) + " · Booking " + (item.booking_count || 0) + "</span>" : "") +
        (item.active === false || item.active === 0 ? ' <span class="badge">Nonaktif</span>' : "") + "</h4>" +
        (def.entity === "portfolio" && item.img ? '<img src="' + esc(item.img) + '" alt="" style="max-height:140px;border-radius:10px">' : "") +
        '<form class="admin-form" data-entity-form="' + def.entity + '" data-id="' + esc(item.id) + '">' +
        def.fields.map((f) => fieldHtml(f, item)).join("") +
        '<div class="full row-gap"><button class="btn btn-gold btn-sm" type="submit">Simpan</button>' +
        '<button class="btn btn-danger btn-sm" type="button" data-entity-delete>Hapus</button></div></form></div>').join("") +
      '<details><summary class="btn btn-outline btn-sm">+ Tambah ' + def.title + "</summary>" +
      '<form class="admin-form" data-entity-form="' + def.entity + '" data-id="">' +
      def.fields.map((f) => fieldHtml(f, null)).join("") +
      '<div class="full"><button class="btn btn-gold btn-sm" type="submit">Tambah</button></div></form></details></div>';
  }).join("");

  $$("[data-entity-form]").forEach((form) => {
    const def = ENTITY_DEFS.find((x) => x.entity === form.dataset.entityForm);
    $$("[data-upload-for]", form).forEach((input) => input.addEventListener("change", async () => {
      const file = input.files[0];
      if (!file) return;
      const box = input.closest(".upload-box");
      const preview = box ? $(".upload-preview", box) : null;
      const bar = box ? $(".upload-progress i", box) : null;
      const status = box ? $(".upload-status", box) : null;
      const setProgress = (pct, msg) => { if (bar) bar.style.width = pct + "%"; if (status) status.textContent = msg; };
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
        setProgress(0, "Format foto belum bisa. Pakai JPG, PNG, atau WebP. Foto HEIC dari iPhone ubah dulu ke JPG.");
        toast("Format foto belum bisa. Pakai JPG, PNG, atau WebP."); return;
      }
      if (file.size > 15 * 1024 * 1024) { setProgress(0, "Foto terlalu besar (maksimal 15MB)."); toast("Foto terlalu besar, maksimal 15MB."); return; }
      // Pratinjau instan sebelum kompresi selesai.
      if (preview) {
        preview.classList.add("has-photo", "uploading");
        preview.innerHTML = '<img alt="Pratinjau foto baru">';
        preview.querySelector("img").src = URL.createObjectURL(file);
      }
      setProgress(18, "Menyiapkan foto…");
      try {
        const dataUrl = await compressImage(file);
        setProgress(55, "Mengunggah foto…");
        const { data } = await post("/api/admin/upload", { data_url: dataUrl }, adminCsrf);
        if (!data.ok) throw new Error(data.error || "Unggahan gagal.");
        form.elements[input.dataset.uploadFor].value = data.url;
        if (preview) {
          preview.classList.remove("uploading");
          preview.innerHTML = '<img src="' + esc(data.url) + '" alt="Pratinjau foto">';
          preview.classList.remove("reveal-photo"); void preview.offsetWidth; preview.classList.add("reveal-photo");
        }
        setProgress(100, "Foto masuk. Klik Simpan supaya tampil di website.");
        toast("Foto masuk. Klik Simpan supaya tampil di website.");
      } catch (err) {
        if (preview) preview.classList.remove("uploading");
        setProgress(0, err.message || "Foto belum masuk. Coba lagi.");
        toast(err.message);
      }
    }));
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const item = {};
      if (form.dataset.id) item.id = form.dataset.id;
      def.fields.forEach(([key, , type]) => {
        const el = form.elements[key];
        if (type === "check") item[key] = el.checked;
        else if (type === "number") item[key] = Number(el.value || 0);
        else if (type === "lines") item[key] = el.value.split("\n").map((s) => s.trim()).filter(Boolean);
        else item[key] = el.value.trim();
      });
      const btn = form.querySelector("[type=submit]"); btn.disabled = true;
      try { await adminPost("/api/admin/save", { entity: def.entity, item }, def.title + " tersimpan."); }
      catch (err) { toast(err.message); btn.disabled = false; }
    });
    const del = $("[data-entity-delete]", form);
    if (del) del.addEventListener("click", async () => {
      if (!confirm("Hapus ini? Isinya hilang dari website.")) return;
      try { await adminPost("/api/admin/delete", { entity: def.entity, id: form.dataset.id }, "Sudah dihapus dari website."); }
      catch (err) { toast(err.message); }
    });
  });
}
function compressImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, 1200 / img.naturalWidth);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fffdf9"; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      let quality = 0.85, dataUrl = canvas.toDataURL("image/jpeg", quality);
      while (dataUrl.length > 700 * 1024 * 1.37 && quality > 0.35) {
        quality -= 0.12;
        dataUrl = canvas.toDataURL("image/jpeg", quality);
      }
      // Foto sangat besar/potret: kecilkan dimensi bertahap sampai muat.
      let shrink = 0.8;
      while (dataUrl.length > 700 * 1024 * 1.37 && shrink > 0.2) {
        const c2 = document.createElement("canvas");
        c2.width = Math.max(320, Math.round(canvas.width * shrink));
        c2.height = Math.max(320, Math.round(canvas.height * shrink));
        const x2 = c2.getContext("2d");
        x2.fillStyle = "#fffdf9"; x2.fillRect(0, 0, c2.width, c2.height);
        x2.drawImage(canvas, 0, 0, c2.width, c2.height);
        dataUrl = c2.toDataURL("image/jpeg", 0.72);
        shrink -= 0.15;
      }
      resolve(dataUrl);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Foto tidak terbaca. Coba foto lain.")); };
    img.src = url;
  });
}

/* ---------- Admin: pengaturan ---------- */
function renderAdminSettings(c, d) {
  const s = d.settings || {};
  c.innerHTML =
    (!digits(s.whatsapp) ? '<div class="warn-box"><strong>Isi dulu:</strong> WhatsApp Farida masih kosong. Tombol WhatsApp di website hanya mengantar pengunjung ke form booking sampai nomor di bawah ini diisi.</div>' : "") +
    '<div class="panel"><h3>Pengaturan Website</h3><form class="admin-form" id="settingsForm">' +
    '<label>WhatsApp Farida<input name="whatsapp" inputmode="tel" value="' + esc(s.whatsapp || "") + '" placeholder="628xxxxxxxxxx"></label>' +
    '<label>Instagram<input name="instagram" value="' + esc(s.instagram || "") + '" placeholder="Contoh: @namaakun (kosongkan bila belum ada)"></label>' +
    '<label>Area layanan<input name="area" value="' + esc(s.area || "") + '" placeholder="Contoh: MANADO AREA"></label>' +
    '<label class="full">Kalimat pembuka di bawah judul utama<textarea name="tagline" rows="2">' + esc(s.tagline || "") + "</textarea></label>" +
    '<label>Pengurang DP dari trial (Rp)<input name="trial_credit" type="number" min="0" value="' + Number(s.trial_credit || 750000) + '"></label>' +
    '<label>DP dari total (%)<input name="dp_percent" type="number" min="0" max="100" value="' + Number(s.dp_percent || 30) + '"></label>' +
    '<label class="check"><input type="checkbox" name="trial_active"' + (s.trial_active ? " checked" : "") + "> Trial mengurangi DP</label>" +
    '<label>Harga makeup pendamping per orang (Rp)<input name="companion_price" type="number" min="0" value="' + Number(s.companion_price || 350000) + '"></label>' +
    '<label class="full">Teks ajakan referral Bridal Circle<textarea name="bridal_circle_text" rows="3">' + esc(s.bridal_circle_text || "") + "</textarea></label>" +
    '<div class="full"><h4>Foto Utama Website</h4><p class="muted">Ini foto besar di halaman depan. Ganti dengan foto asli Farida. Bila dikosongkan, foto contoh bawaan yang tampil.</p></div>' +
    fieldHtml(["hero_img", "Foto besar halaman depan (tempel link atau unggah)", "image"], s) +
    fieldHtml(["hero_secondary_img", "Foto kecil halaman depan (tempel link atau unggah)", "image"], s) +
    '<div class="full"><button class="btn btn-gold" type="submit">Simpan Pengaturan</button></div></form></div>' +
    '<div class="panel"><h3>Cara menyebar link website</h3>' +
    "<p>1. Salin link website di bawah. 2. Tempel di bio WhatsApp Business, dan di bio Instagram bila akunnya sudah dibuat. 3. Buat QR dari link yang sama untuk kartu nama. 4. Arahkan calon klien ke <strong>Cek Tanggal</strong> dan <strong>Kuis Look</strong>. Nama dari kuis masuk ke tab Calon Klien.</p>" +
    '<div class="row-gap"><button class="btn btn-outline btn-sm" type="button" id="copySiteLink">Salin Link Website</button>' +
    '<button class="btn btn-outline btn-sm" type="button" id="copyQuizLink">Salin Link Kuis</button></div></div>' +
    '<div class="panel"><h3>Ganti Password</h3><form class="admin-form" id="passwordForm">' +
    '<label>Password saat ini<input type="password" name="current" required autocomplete="current-password"></label>' +
    '<label>Password baru<input type="password" name="next" required minlength="10" autocomplete="new-password" placeholder="Minimal 10 karakter"></label>' +
    '<div><button class="btn btn-gold btn-sm" type="submit" style="margin-top:24px">Ganti Password</button></div></form></div>' +
    ((d.audit_log || []).length ? '<div class="panel"><h3>Catatan perubahan terakhir</h3>' +
      (d.audit_log || []).slice(0, 15).map((a) => '<div class="admin-meta">' + esc(String(a.ts || "").slice(0, 16).replace("T", " ")) + " · " +
        esc(a.action || "") + (a.detail ? " — " + esc(a.detail) : "") + "</div>").join("") + "</div>" : "");

  $("#settingsForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target;
    const item = {
      whatsapp: f.elements.whatsapp.value.trim(), instagram: f.elements.instagram.value.trim(),
      area: f.elements.area.value.trim(), tagline: f.elements.tagline.value.trim(),
      trial_credit: Number(f.elements.trial_credit.value || 0),
      dp_percent: Number(f.elements.dp_percent.value || 30),
      trial_active: f.elements.trial_active.checked,
      bridal_circle_text: f.elements.bridal_circle_text.value.trim(),
      companion_price: Number(f.elements.companion_price.value || 350000),
      hero_img: f.elements.hero_img.value.trim(),
      hero_secondary_img: f.elements.hero_secondary_img.value.trim(),
    };
    try { await adminPost("/api/admin/save", { entity: "settings", item }, "Pengaturan tersimpan."); }
    catch (err) { toast(err.message); }
  });
  // Upload foto hero memakai alur pratinjau+progress yang sama.
  $$("[data-upload-for]", $("#settingsForm")).forEach((input) => input.addEventListener("change", async () => {
    const file = input.files[0]; if (!file) return;
    const box = input.closest(".upload-box");
    const preview = box ? $(".upload-preview", box) : null;
    const bar = box ? $(".upload-progress i", box) : null;
    const status = box ? $(".upload-status", box) : null;
    const setProgress = (pct, msg) => { if (bar) bar.style.width = pct + "%"; if (status) status.textContent = msg; };
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { setProgress(0, "Pakai JPG, PNG, atau WebP."); toast("Format foto belum bisa. Pakai JPG, PNG, atau WebP."); return; }
    if (preview) { preview.classList.add("has-photo", "uploading"); preview.innerHTML = '<img alt="Pratinjau foto baru">'; preview.querySelector("img").src = URL.createObjectURL(file); }
    setProgress(18, "Menyiapkan foto…");
    try {
      const dataUrl = await compressImage(file);
      setProgress(55, "Mengunggah foto…");
      const { data } = await post("/api/admin/upload", { data_url: dataUrl }, adminCsrf);
      if (!data.ok) throw new Error(data.error || "Unggahan gagal.");
      $("#settingsForm").elements[input.dataset.uploadFor].value = data.url;
      if (preview) { preview.classList.remove("uploading"); preview.innerHTML = '<img src="' + esc(data.url) + '" alt="Pratinjau foto">'; preview.classList.add("reveal-photo"); }
      setProgress(100, "Foto masuk. Klik Simpan Pengaturan supaya tampil di website.");
      toast("Foto masuk. Klik Simpan Pengaturan.");
    } catch (err) { if (preview) preview.classList.remove("uploading"); setProgress(0, err.message); toast(err.message); }
  }));
  const copy = async (text, msg) => {
    try { await navigator.clipboard.writeText(text); toast(msg); }
    catch (_) { toast("Belum tersalin. Salin manual: " + text); }
  };
  $("#copySiteLink").addEventListener("click", () => copy(location.origin + "/", "Link website tersalin. Tempel di bio atau chat."));
  $("#copyQuizLink").addEventListener("click", () => copy(location.origin + "/#kuis", "Link kuis tersalin. Tempel di bio atau chat."));
  $("#passwordForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target;
    if (f.elements.next.value.length < 10) return toast("Password baru minimal 10 karakter. Tambah huruf atau angka.");
    try {
      const { data } = await post("/api/admin/password",
        { current: f.elements.current.value, next: f.elements.next.value }, adminCsrf);
      if (!data.ok) throw new Error(data.error || "Password belum terganti. Cek password saat ini.");
      f.reset(); toast("Password sudah diganti. Pakai password baru saat masuk lagi.");
    } catch (err) { toast(err.message); }
  });
}

/* ---------- Before–After slider ---------- */
(function baSlider() {
  const box = $("#baSlider"), wrap = $("#baBeforeWrap"), handle = $("#baHandle");
  if (!box) return;
  const beforeImg = $(".ba-before", box);
  function syncWidth() { beforeImg.style.width = box.clientWidth - 20 + "px"; }
  function setPos(clientX) {
    const r = box.getBoundingClientRect();
    const pct = Math.min(96, Math.max(4, (clientX - r.left) / r.width * 100));
    wrap.style.width = "calc(" + pct + "% - 10px)";
    handle.style.left = pct + "%";
    handle.setAttribute("aria-valuenow", Math.round(pct));
  }
  let dragging = false;
  box.addEventListener("pointerdown", (e) => { dragging = true; box.setPointerCapture(e.pointerId); setPos(e.clientX); });
  box.addEventListener("pointermove", (e) => { if (dragging) setPos(e.clientX); });
  box.addEventListener("pointerup", () => { dragging = false; });
  box.addEventListener("pointercancel", () => { dragging = false; });
  handle.addEventListener("keydown", (e) => {
    const cur = Number(handle.getAttribute("aria-valuenow") || 50);
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const pct = Math.min(96, Math.max(4, cur + (e.key === "ArrowRight" ? 4 : -4)));
      const r = box.getBoundingClientRect();
      setPos(r.left + r.width * pct / 100);
    }
  });
  window.addEventListener("resize", syncWidth);
  syncWidth();
  setTimeout(syncWidth, 600);
})();

/* ---------- Inisialisasi ---------- */
$("#year").textContent = new Date().getFullYear();
try { renderAll(); } catch (e) { $$(".reveal").forEach((el) => el.classList.add("in")); }
initAnimations();
refreshSite(true);
function isAdminRoute() {
  return /^\/admin\/?$/.test(location.pathname) || location.hash === "#admin";
}
if (isAdminRoute()) openAdmin();
window.addEventListener("hashchange", () => { if (location.hash === "#admin") openAdmin(); });
