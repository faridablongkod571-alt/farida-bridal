// Test worker FARIDA BRIDAL dengan mock D1 berbasis node:sqlite (DatabaseSync).
// Jalankan: node test/worker.test.mjs
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

// --- Regresi ketuk HP: curtain tidak boleh mengunci layar ---
{
  const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
  const css = readFileSync(new URL("../public/styles.css", import.meta.url), "utf8");
  const js = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
  assert.ok(css.includes("@keyframes curtain-auto-hide"), "curtain harus hilang via CSS walau JS gagal");
  assert.ok(!html.includes("cdn.jsdelivr.net"), "CDN animasi tidak boleh memblokir app.js (defer chain)");
  assert.ok(html.includes("app.js?v="), "app.js harus cache-busting");
  assert.ok((html.match(/data-open-admin/g) || []).length >= 3, "tombol Admin di header, footer, dan bar bawah HP");
  assert.ok(!html.includes("onerror="), "inline onerror diblokir CSP, tidak boleh ada");
  assert.ok(js.includes("/^\\/admin\\/?$/"), "/admin dan /admin/ harus langsung membuka panel");
  assert.ok(js.includes('closest("[data-open-admin]")'), "tombol Admin harus via delegasi dokumen");
  assert.ok(js.includes('addEventListener("pointerdown"'), "curtain harus merespons sentuhan");
  assert.ok(html.includes('src="/app.js?v='), "aset harus path absolut agar /admin/ tidak 404");
  console.log("ok - regresi ketuk HP (curtain/Admin/CDN/CSP)");
}

// --- Regresi build: aset yang DISAJIKAN harus persis sama dengan sumber ---
// Bug lama: String.replace(token, JSON.stringify(content)) menafsirkan $$
// di app.js menjadi $, menghasilkan const $ ganda -> SyntaxError -> semua
// handler (termasuk Admin) mati di browser walau file sumber benar.
{
  execFileSync(process.execPath, ["scripts/build.mjs"], {
    cwd: new URL("..", import.meta.url), stdio: "pipe",
  });
  const dist = readFileSync(new URL("../dist/worker.js", import.meta.url), "utf8");
  const marker = "const ASSETS = ";
  const expr = dist.slice(dist.lastIndexOf(marker) + marker.length).trim().replace(/;$/, "");
  const assets = new Function("return (" + expr + ")")();
  const srcHtml = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
  const srcCss = readFileSync(new URL("../public/styles.css", import.meta.url), "utf8");
  const srcJs = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
  assert.equal(assets.html, srcHtml, "HTML tersaji harus persis sama dengan sumber");
  assert.equal(assets.css, srcCss, "CSS tersaji harus persis sama dengan sumber");
  assert.equal(assets.js, srcJs, "JS tersaji harus persis sama dengan sumber (pola $ tidak boleh rusak)");
  assert.ok(assets.js.includes("const $$"), "helper $$ harus utuh di JS tersaji");
  new Function(assets.js); // kompilasi saja: SyntaxError bila aset rusak
  console.log("ok - regresi build: aset tersaji utuh & JS bisa dikompilasi");
}

// --- Mock D1: prepare().bind().first()/all()/run() + batch() ---
function createMockD1() {
  const sqlite = new DatabaseSync(":memory:");
  const db = {
    prepare(sql) {
      let params = [];
      const stmt = {
        bind(...args) {
          params = args;
          return stmt;
        },
        async first() {
          const row = sqlite.prepare(sql).get(...params);
          return row ?? null;
        },
        async all() {
          const results = sqlite.prepare(sql).all(...params);
          return { results, success: true, meta: {} };
        },
        async run() {
          const info = sqlite.prepare(sql).run(...params);
          return {
            success: true,
            meta: { changes: Number(info.changes), last_row_id: Number(info.lastInsertRowid) },
          };
        },
        __exec() {
          return stmt.run();
        },
      };
      return stmt;
    },
    async batch(statements) {
      const out = [];
      for (const s of statements) out.push(await s.__exec());
      return out;
    },
  };
  return db;
}

const env = { DB: createMockD1() };
const BASE = "https://bridal.example.test";

async function call(path, { method = "GET", body, cookie, csrf, headers = {} } = {}) {
  const h = { ...headers };
  if (body !== undefined) h["Content-Type"] = "application/json";
  if (cookie) h["Cookie"] = cookie;
  if (csrf) h["x-csrf"] = csrf;
  const res = await worker.fetch(
    new Request(BASE + path, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined }),
    env
  );
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch (_) {}
  return { res, status: res.status, data, text };
}

function sessionCookie(res) {
  const setCookie = res.headers.get("set-cookie") || "";
  const m = setCookie.match(/fb_session=([^;]+)/);
  return m ? `fb_session=${m[1]}` : null;
}

function futureDate(days) {
  const d = new Date(Date.now() + 8 * 3600 * 1000 + days * 24 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}

let passed = 0;
function ok(name) {
  passed++;
  console.log(`  ✓ ${name}`);
}

const dateBooking = futureDate(30);
const dateHold = futureDate(31);
const dateBlocked = futureDate(32);

// --- 1. Site + seed ---
{
  const { status, data, res } = await call("/api/site");
  assert.equal(status, 200);
  assert.equal(data.ok, true);
  assert.equal(data.needs_setup, true);
  assert.equal(data.settings.trial_credit, 750000);
  assert.equal(data.settings.trial_active, true);
  assert.equal(data.settings.dp_percent, 30);
  assert.equal(data.packages.length, 3);
  const signature = data.packages.find((p) => p.name === "Signature");
  assert.equal(signature.price, 3500000);
  assert.equal(signature.featured, 1);
  assert.ok(Array.isArray(signature.features) && signature.features.length > 0);
  assert.ok(data.packages.every((p) => p.desc.includes("(harga contoh)")));
  assert.equal(data.addons.length, 4);
  assert.equal(data.portfolio.length, 12);
  assert.ok(data.portfolio.every((p) => p.img.startsWith("https://images.pexels.com/photos/")));
  assert.equal(data.testimonials.length, 3);
  assert.equal(data.faqs.length, 5);
  assert.deepEqual(data.availability, { blocked: [], booked: [], held: [] });
  assert.equal(res.headers.get("x-content-type-options"), "nosniff");
  assert.ok((res.headers.get("content-security-policy") || "").includes("cdn.jsdelivr.net"));
  ok("GET /api/site seed lengkap + security headers");

  const html = await call("/");
  assert.equal(html.status, 200);
  const favicon = await call("/favicon.svg");
  assert.equal(favicon.status, 200);
  assert.ok(favicon.text.includes("FB"));
  const notFound = await call("/tidak-ada");
  assert.equal(notFound.status, 404);
  ok("routing statis /, /favicon.svg, 404");

  // Route admin dari dist Worker (aset nyata): panel terbuka dari server.
  const distWorker = (await import("../dist/worker.js?admin-route-test")).default;
  for (const p of ["/admin", "/admin/"]) {
    const res = await distWorker.fetch(new Request(BASE + p), env);
    const text = await res.text();
    assert.equal(res.status, 200, p + " harus 200");
    assert.ok(text.includes('<section class="admin" id="adminPanel"'), p + ": panel admin tidak boleh hidden");
    assert.ok(text.includes("Memeriksa sesi"), p + ": placeholder sesi harus langsung tampil");
    assert.ok(text.includes('class="admin-route"'), p + ": curtain harus disembunyikan di route admin");
    assert.ok(text.includes('src="/app.js?v='), p + ": app.js path absolut");
  }
  const homeRes = await distWorker.fetch(new Request(BASE + "/"), env);
  const homeText = await homeRes.text();
  assert.ok(homeText.includes('<section class="admin hidden" id="adminPanel"'), "homepage: panel admin tetap hidden sampai tombol diklik");
  ok("route /admin & /admin/ membuka panel dari server, homepage tetap client");
}

// --- 2. Admin data tanpa login -> 401 ---
{
  const { status } = await call("/api/admin/data");
  assert.equal(status, 401);
  ok("GET /api/admin/data tanpa login = 401");
}

// --- 3. Setup + me + csrf ---
let cookie, csrf;
{
  const short = await call("/api/admin/setup", { method: "POST", body: { password: "pendek" } });
  assert.equal(short.status, 400);

  const setup = await call("/api/admin/setup", { method: "POST", body: { password: "kata-sandi-kuat-123" } });
  assert.equal(setup.status, 200);
  assert.equal(setup.data.ok, true);
  assert.ok(setup.data.csrf);
  cookie = sessionCookie(setup.res);
  csrf = setup.data.csrf;
  assert.ok(cookie);
  assert.ok((setup.res.headers.get("set-cookie") || "").includes("HttpOnly"));

  const again = await call("/api/admin/setup", { method: "POST", body: { password: "kata-sandi-lain-123" } });
  assert.equal(again.status, 409);

  const me = await call("/api/admin/me", { cookie });
  assert.equal(me.data.needs_setup, false);
  assert.equal(me.data.authenticated, true);
  assert.equal(me.data.csrf, csrf);

  const meAnon = await call("/api/admin/me");
  assert.equal(meAnon.data.authenticated, false);
  assert.equal(meAnon.data.csrf, null);
  ok("setup admin + me + cookie HttpOnly");

  // Mutasi tanpa CSRF -> 403
  const noCsrf = await call("/api/admin/save", {
    method: "POST",
    cookie,
    body: { entity: "settings", item: { area: "Manado" } },
  });
  assert.equal(noCsrf.status, 403);
  ok("mutasi admin tanpa x-csrf = 403");
}

// --- 4. Login salah beberapa kali (rate limit tidak perlu penuh), lalu benar ---
{
  const logout = await call("/api/admin/logout", { method: "POST", cookie, csrf, body: {} });
  assert.equal(logout.status, 200);
  const meAfter = await call("/api/admin/me", { cookie });
  assert.equal(meAfter.data.authenticated, false);

  for (let i = 0; i < 3; i++) {
    const bad = await call("/api/admin/login", { method: "POST", body: { password: "salah-terus-123" } });
    assert.equal(bad.status, 401);
  }
  const good = await call("/api/admin/login", { method: "POST", body: { password: "kata-sandi-kuat-123" } });
  assert.equal(good.status, 200);
  cookie = sessionCookie(good.res);
  csrf = good.data.csrf;
  assert.ok(cookie && csrf);
  ok("logout, 3x login salah = 401, login benar tetap bisa");
}

// --- 5. Admin: buat referral + blocked date via save, cek data ---
let signatureId, retouchId;
{
  const ref = await call("/api/admin/save", {
    method: "POST", cookie, csrf,
    body: { entity: "referral", item: { code: "RANI10", name: "Rani", type: "pelanggan", active: 1 } },
  });
  assert.equal(ref.status, 200);
  assert.ok(ref.data.id);

  const blocked = await call("/api/admin/save", {
    method: "POST", cookie, csrf,
    body: { entity: "blocked", item: { date: dateBlocked, note: "Libur" } },
  });
  assert.equal(blocked.status, 200);

  const data = await call("/api/admin/data", { cookie });
  assert.equal(data.status, 200);
  assert.equal(data.data.referrals.length, 1);
  assert.equal(data.data.referrals[0].lead_count, 0);
  assert.equal(data.data.referrals[0].booking_count, 0);
  assert.equal(data.data.blocked_dates.length, 1);
  assert.ok(data.data.audit_log.length > 0);
  signatureId = data.data.packages.find((p) => p.name === "Signature").id;
  retouchId = data.data.addons.find((a) => a.name === "Retouch resepsi").id;
  ok("admin save referral + blocked, admin data dengan count");
}

// --- 6. Booking: referral invalid ditolak, tanggal blocked 409 ---
{
  const invalidRef = await call("/api/booking", {
    method: "POST",
    body: { name: "Sinta", whatsapp: "081234567890", date: dateBooking, package_id: signatureId, referral_code: "TIDAKADA" },
  });
  assert.equal(invalidRef.status, 400);
  assert.equal(invalidRef.data.error, "Kode referral tidak valid");

  const blocked = await call("/api/booking", {
    method: "POST",
    body: { name: "Sinta", whatsapp: "081234567890", date: dateBlocked, package_id: signatureId },
  });
  assert.equal(blocked.status, 409);

  const past = await call("/api/booking", {
    method: "POST",
    body: { name: "Sinta", whatsapp: "081234567890", date: "2020-01-01", package_id: signatureId },
  });
  assert.equal(past.status, 400);
  ok("booking referral invalid = 400, blocked = 409, masa lalu = 400");
}

// --- 7. Booking valid + trial credit + referral valid ---
let bookingCode;
{
  const res = await call("/api/booking", {
    method: "POST",
    body: {
      name: "Sinta Maharani",
      whatsapp: "081234567890",
      date: dateBooking,
      package_id: signatureId,
      look: "Soft glam",
      companions: 1,
      addons: [retouchId],
      trial: true,
      referral_code: "rani10",
      notes: "Akad pagi",
    },
  });
  assert.equal(res.status, 200, JSON.stringify(res.data));
  // estimate = 3.500.000 + pendamping termasuk paket (0) + 500.000 = 4.000.000
  assert.equal(res.data.estimate, 4000000);
  // dp = 30% * 4.000.000 - 750.000 = 450.000
  assert.equal(res.data.dp_due, 450000);
  assert.equal(res.data.trial_credit, 750000);
  assert.match(res.data.code, /^FB-[A-Z0-9]{6}$/);
  bookingCode = res.data.code;
  ok("booking valid: estimate, dp_due, trial credit server-side");

  // Tanggal yang sama sekarang booked -> 409 untuk orang lain
  const clash = await call("/api/booking", {
    method: "POST",
    body: { name: "Orang Lain", whatsapp: "082298765432", date: dateBooking, package_id: signatureId },
  });
  assert.equal(clash.status, 409);

  const site = await call("/api/site");
  assert.ok(site.data.availability.booked.includes(dateBooking));
  assert.ok(site.data.availability.blocked.includes(dateBlocked));
  ok("tanggal terbooking muncul di availability & konflik 409");
}

// --- 8. Hold: konflik orang lain, konversi hold sendiri saat booking ---
{
  const hold = await call("/api/hold", {
    method: "POST",
    body: { name: "Dewi", whatsapp: "085711112222", date: dateHold, package_id: signatureId },
  });
  assert.equal(hold.status, 200, JSON.stringify(hold.data));
  assert.match(hold.data.code, /^FBH-[A-Z0-9]{6}$/);
  const msLeft = hold.data.expires_at - Date.now();
  assert.ok(msLeft > 23 * 3600 * 1000 && msLeft <= 24 * 3600 * 1000);

  const holdClash = await call("/api/hold", {
    method: "POST",
    body: { name: "Orang Lain", whatsapp: "082298765432", date: dateHold, package_id: signatureId },
  });
  assert.equal(holdClash.status, 409);

  const bookingClash = await call("/api/booking", {
    method: "POST",
    body: { name: "Orang Lain", whatsapp: "082298765432", date: dateHold, package_id: signatureId },
  });
  assert.equal(bookingClash.status, 409);

  // Pemilik hold booking di tanggal yang sama -> konversi
  const convert = await call("/api/booking", {
    method: "POST",
    body: { name: "Dewi", whatsapp: "085711112222", date: dateHold, package_id: signatureId },
  });
  assert.equal(convert.status, 200, JSON.stringify(convert.data));

  const holdStatus = await call(`/api/status?code=${hold.data.code}&whatsapp=085711112222`);
  assert.equal(holdStatus.status, 200);
  assert.equal(holdStatus.data.type, "hold");
  assert.equal(holdStatus.data.status, "converted");
  ok("hold 24 jam, konflik 409, konversi hold sendiri");
}

// --- 9. Lead + referral invalid ---
{
  const lead = await call("/api/lead", {
    method: "POST",
    body: { name: "Maya", whatsapp: "081355566677", source: "quiz", context: "Signature Look: soft glam", referral_code: "RANI10" },
  });
  assert.equal(lead.status, 200);
  assert.equal(lead.data.ok, true);

  const badLead = await call("/api/lead", {
    method: "POST",
    body: { name: "Maya", whatsapp: "081355566677", source: "quiz", referral_code: "NGACO" },
  });
  assert.equal(badLead.status, 400);
  ok("lead valid + referral invalid = 400");
}

// --- 10. Status booking ---
{
  const st = await call(`/api/status?code=${bookingCode}&whatsapp=081234567890`);
  assert.equal(st.status, 200);
  assert.equal(st.data.type, "booking");
  assert.equal(st.data.status, "Baru");
  assert.equal(st.data.date, dateBooking);
  assert.equal(st.data.package_name, "Signature");
  assert.equal(st.data.estimate, 4000000);
  assert.equal(st.data.dp_due, 450000);

  const wrongWa = await call(`/api/status?code=${bookingCode}&whatsapp=089999999999`);
  assert.equal(wrongWa.status, 404);
  ok("status booking cocok code+whatsapp, whatsapp salah = 404");
}

// --- 11. Upload gambar kecil + serve /img/:id ---
{
  // PNG 1x1 transparan
  const pngB64 =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=";
  const up = await call("/api/admin/upload", {
    method: "POST", cookie, csrf,
    body: { data_url: `data:image/png;base64,${pngB64}` },
  });
  assert.equal(up.status, 200, JSON.stringify(up.data));
  assert.match(up.data.url, /^\/img\/[a-f0-9]+$/);

  const imgRes = await worker.fetch(new Request(BASE + up.data.url), env);
  assert.equal(imgRes.status, 200);
  assert.equal(imgRes.headers.get("content-type"), "image/png");
  const bytes = new Uint8Array(await imgRes.arrayBuffer());
  assert.equal(bytes[0], 0x89);
  assert.equal(bytes[1], 0x50);

  const badType = await call("/api/admin/upload", {
    method: "POST", cookie, csrf,
    body: { data_url: "data:image/gif;base64,R0lGODlhAQABAAAAACw=" },
  });
  assert.equal(badType.status, 400);
  ok("upload PNG kecil + GET /img/:id binary, gif ditolak");
}

// --- 12. Admin update booking/lead/hold + referral count + password ---
{
  const data = await call("/api/admin/data", { cookie });
  const booking = data.data.bookings.find((b) => b.code === bookingCode);
  assert.ok(booking);
  const upd = await call("/api/admin/booking", {
    method: "POST", cookie, csrf,
    body: { id: booking.id, status: "DP", dp_paid: 555000 },
  });
  assert.equal(upd.status, 200);
  const badStatus = await call("/api/admin/booking", {
    method: "POST", cookie, csrf,
    body: { id: booking.id, status: "Ngaco" },
  });
  assert.equal(badStatus.status, 400);

  const lead = data.data.leads.find((l) => l.source === "quiz");
  assert.ok(lead);
  assert.ok(lead.follow_up_at > new Date().toISOString().slice(0, 10) || lead.follow_up_at >= futureDate(0));
  const leadUpd = await call("/api/admin/lead", {
    method: "POST", cookie, csrf,
    body: { id: lead.id, status: "Dihubungi", notes: "Sudah WA" },
  });
  assert.equal(leadUpd.status, 200);

  // Referral count: 1 booking (Sinta) + lead (booking Sinta + quiz Maya) >= 2
  const data2 = await call("/api/admin/data", { cookie });
  const ref = data2.data.referrals.find((r) => r.code === "RANI10");
  assert.equal(ref.booking_count, 1);
  assert.ok(ref.lead_count >= 2);

  // Ganti password lalu login dengan yang baru
  const pw = await call("/api/admin/password", {
    method: "POST", cookie, csrf,
    body: { current: "kata-sandi-kuat-123", next: "kata-sandi-baru-456" },
  });
  assert.equal(pw.status, 200);
  const logout = await call("/api/admin/logout", { method: "POST", cookie, csrf, body: {} });
  assert.equal(logout.status, 200);
  const oldLogin = await call("/api/admin/login", { method: "POST", body: { password: "kata-sandi-kuat-123" } });
  assert.equal(oldLogin.status, 401);
  const newLogin = await call("/api/admin/login", { method: "POST", body: { password: "kata-sandi-baru-456" } });
  assert.equal(newLogin.status, 200);
  ok("admin update booking/lead, referral count, ganti password");
}

// --- 13. Audit final: addon_ids, harga pendamping, WA normalisasi, animasi foto ---
{
  const login = await call("/api/admin/login", { method: "POST", body: { password: "kata-sandi-baru-456" } });
  assert.equal(login.status, 200);
  cookie = sessionCookie(login.res); csrf = login.data.csrf;
  const save = await call("/api/admin/save", { method: "POST", cookie, csrf,
    body: { entity: "settings", item: { companion_price: 400000, whatsapp: "081234567890" } } });
  assert.equal(save.status, 200);
  const site = await call("/api/site");
  assert.equal(site.data.settings.companion_price, 400000);
  assert.equal(site.data.settings.whatsapp, "6281234567890");
  assert.ok((site.res.headers.get("content-security-policy") || "").includes("img-src 'self' data: https:"));
  const essential = site.data.packages.find((x) => x.name === "Essential");
  const retouch = site.data.addons.find((x) => /retouch/i.test(x.name));
  const bk = await call("/api/booking", { method: "POST", body: {
    name: "Audit Final", whatsapp: "081200001111", date: futureDate(45),
    package_id: essential.id, companions: 1, addon_ids: [retouch.id], trial: false } });
  assert.equal(bk.status, 200);
  assert.equal(bk.data.estimate, essential.price + 400000 + retouch.price);
  const js = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
  const css = readFileSync(new URL("../public/styles.css", import.meta.url), "utf8");
  assert.ok(js.includes("upload-preview") && js.includes("upload-progress"), "upload foto harus ada pratinjau + progress");
  assert.ok(js.includes("normalizeWaNum"), "WA owner format 08 harus dinormalisasi");
  assert.ok(css.includes("photo-reveal") && css.includes("shimmer"), "animasi foto elegan harus ada");
  ok("audit final: addon_ids terhitung, harga pendamping dari pengaturan, WA 08 dinormalisasi, animasi foto");
}

console.log(`\nSemua ${passed} grup test lulus.`);
