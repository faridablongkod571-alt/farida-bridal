// FARIDA BRIDAL — Cloudflare Worker (produksi)
// Binding: D1 env.DB. Aset statis disuntikkan build script koordinator (lihat ASSETS di akhir file).

const SESSION_COOKIE = "fb_session";
const SESSION_MAX_AGE = 7 * 24 * 60 * 60; // 7 hari (detik)
const HOLD_MS = 24 * 60 * 60 * 1000;
const MAX_BODY_BYTES = 2 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 800 * 1024;
const COMPANION_PRICE = 350000;
const MAX_MONEY = 1000000000; // batas wajar Rp1 miliar: cegah typo/overflow estimasi
const MAX_IMAGE_PIXELS = 40000000; // cegah decompression bomb dari file kecil
const MAX_ACTIVE_HOLDS_PER_WA = 3;
const MAX_UNPAID_BOOKINGS_PER_WA = 3;
const MAX_LEADS_PER_WA_PER_DAY = 10;
const BOOKING_STATUSES = ["Baru", "Konsultasi", "DP", "Trial", "Lunas", "Selesai", "Batal"];
const SETTINGS_KEYS = ["whatsapp", "instagram", "area", "tagline", "trial_credit", "trial_active", "dp_percent", "bridal_circle_text", "companion_price", "hero_img", "hero_secondary_img"];

// ---------------------------------------------------------------------------
// Util dasar
// ---------------------------------------------------------------------------

function securityHeaders(extra = {}) {
  return {
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "DENY",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "Content-Security-Policy": [
      "default-src 'self'",
      "script-src 'self' https://cdn.jsdelivr.net",
      "style-src 'self' https://fonts.googleapis.com 'unsafe-inline'",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob: https:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join("; "),
    ...extra,
  };
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: securityHeaders({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extraHeaders }),
  });
}

function err(message, status = 400) {
  return json({ ok: false, error: message }, status);
}

function textResponse(body, contentType, status = 200, extraHeaders = {}) {
  return new Response(body, { status, headers: securityHeaders({ "Content-Type": contentType, ...extraHeaders }) });
}

const nowIso = () => new Date().toISOString();

// Tanggal hari ini menurut WITA (UTC+8, pendekatan tetap).
function todayWita(offsetDays = 0) {
  const d = new Date(Date.now() + 8 * 60 * 60 * 1000 + offsetDays * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

function isValidDateStr(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function normalizeWhatsapp(raw) {
  let digits = String(raw ?? "").replace(/\D/g, "");
  if (digits.startsWith("0")) digits = "62" + digits.slice(1);
  else if (digits.startsWith("8")) digits = "62" + digits;
  return digits;
}

function validWhatsapp(normalized) {
  return /^628\d{7,12}$/.test(normalized);
}

function cleanStr(v, max = 500) {
  return String(v ?? "").trim().slice(0, max);
}

function toInt(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
}

function toBoolInt(v, fallback = 0) {
  if (v === undefined || v === null) return fallback;
  return v === true || v === 1 || v === "1" || v === "true" ? 1 : 0;
}

function randomCode(prefix) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let s = "";
  for (const b of bytes) s += alphabet[b % alphabet.length];
  return prefix + s;
}

function randomHex(bytesLen) {
  const bytes = new Uint8Array(bytesLen);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function bytesToBase64(bytes) {
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function base64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a, b) {
  const ea = new TextEncoder().encode(String(a));
  const eb = new TextEncoder().encode(String(b));
  let diff = ea.length ^ eb.length;
  const len = Math.max(ea.length, eb.length);
  for (let i = 0; i < len; i++) diff |= (ea[i % Math.max(ea.length, 1)] || 0) ^ (eb[i % Math.max(eb.length, 1)] || 0);
  return diff === 0;
}

async function hashPassword(password, saltBytes, iter) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: saltBytes, iterations: iter }, key, 256);
  return bytesToBase64(new Uint8Array(bits));
}

// ---------------------------------------------------------------------------
// D1 helpers (semua prepared/bound)
// ---------------------------------------------------------------------------

async function qFirst(db, sql, ...params) {
  return db.prepare(sql).bind(...params).first();
}
async function qAll(db, sql, ...params) {
  const res = await db.prepare(sql).bind(...params).all();
  return res?.results ?? res ?? [];
}
async function qRun(db, sql, ...params) {
  return db.prepare(sql).bind(...params).run();
}

async function audit(db, action, detail = "") {
  try {
    await qRun(db, "INSERT INTO audit_log (action, detail, ts) VALUES (?, ?, ?)", action, cleanStr(detail, 500), nowIso());
  } catch (_) {
    // Audit tidak boleh menggagalkan operasi utama.
  }
}

// ---------------------------------------------------------------------------
// Skema + seed (idempotent)
// ---------------------------------------------------------------------------

const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT)",
  "CREATE TABLE IF NOT EXISTS admin_auth (id INTEGER PRIMARY KEY CHECK(id=1), hash TEXT, salt TEXT, iter INTEGER, created_at TEXT)",
  "CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, csrf TEXT, expires INTEGER)",
  "CREATE TABLE IF NOT EXISTS login_attempts (id INTEGER PRIMARY KEY AUTOINCREMENT, ip TEXT, ts INTEGER, ok INTEGER)",
  "CREATE TABLE IF NOT EXISTS packages (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, price INTEGER, desc TEXT, features TEXT, featured INTEGER, active INTEGER, sort INTEGER)",
  "CREATE TABLE IF NOT EXISTS addons (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, price INTEGER, active INTEGER)",
  "CREATE TABLE IF NOT EXISTS portfolio (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, category TEXT, img TEXT, active INTEGER, sort INTEGER)",
  "CREATE TABLE IF NOT EXISTS testimonials (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, text TEXT, event TEXT, active INTEGER)",
  "CREATE TABLE IF NOT EXISTS faqs (id INTEGER PRIMARY KEY AUTOINCREMENT, q TEXT, a TEXT, active INTEGER)",
  "CREATE TABLE IF NOT EXISTS referrals (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT UNIQUE, name TEXT, type TEXT, active INTEGER)",
  "CREATE TABLE IF NOT EXISTS blocked_dates (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT UNIQUE, note TEXT)",
  "CREATE TABLE IF NOT EXISTS bookings (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT UNIQUE, name TEXT, whatsapp TEXT, date TEXT, package_id INTEGER, package_name TEXT, look TEXT, companions INTEGER, addons TEXT, trial INTEGER, referral_code TEXT, notes TEXT, estimate INTEGER, dp_due INTEGER, dp_paid INTEGER DEFAULT 0, status TEXT, created_at TEXT)",
  "CREATE TABLE IF NOT EXISTS holds (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT UNIQUE, name TEXT, whatsapp TEXT, date TEXT, package_name TEXT, expires_at INTEGER, status TEXT, created_at TEXT)",
  "CREATE TABLE IF NOT EXISTS leads (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, whatsapp TEXT, source TEXT, context TEXT, referral_code TEXT, status TEXT, follow_up_at TEXT, notes TEXT, created_at TEXT)",
  "CREATE TABLE IF NOT EXISTS images (id TEXT PRIMARY KEY, mime TEXT, data TEXT, created_at TEXT)",
  "CREATE TABLE IF NOT EXISTS audit_log (id INTEGER PRIMARY KEY AUTOINCREMENT, action TEXT, detail TEXT, ts TEXT)",
  "CREATE TABLE IF NOT EXISTS rate_limits (id INTEGER PRIMARY KEY AUTOINCREMENT, ip TEXT, endpoint TEXT, ts INTEGER)",
  "CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_active_date ON bookings(date) WHERE status != 'Batal'",
  "CREATE UNIQUE INDEX IF NOT EXISTS idx_holds_active_date ON holds(date) WHERE status = 'active'",
];

const SEED_SETTINGS = {
  whatsapp: "",
  instagram: "",
  area: "Area layanan dapat diatur admin",
  tagline: "Pilih look, cek tanggal, lalu tahan tanggalnya 24 jam tanpa DP. Harga dan foto di halaman ini masih contoh, harga final tanyakan ke Farida.",
  trial_credit: "750000",
  trial_active: "1",
  dp_percent: "30",
  bridal_circle_text: "Pernah makeup di Farida? Bagikan kode Anda ke sahabat yang akan menikah. Tanyakan apresiasi yang sedang berlaku ke Farida.",
  companion_price: "350000",
  hero_img: "",
  hero_secondary_img: "",
};

const SEED_PACKAGES = [
  {
    name: "Essential",
    price: 1850000,
    desc: "Harga contoh. Makeup pengantin untuk akad atau resepsi.",
    features: ["Makeup pengantin soft glam", "Hairdo / hijabdo", "Bulu mata premium", "Touch-up kit"],
    featured: 0,
    sort: 1,
  },
  {
    name: "Signature",
    price: 3500000,
    desc: "Harga contoh. Akad sampai resepsi, termasuk retouch.",
    features: ["Makeup akad + retouch resepsi", "Hairdo / hijabdo dua look", "Bulu mata premium", "Makeup 1 pendamping", "Touch-up kit eksklusif"],
    featured: 1,
    sort: 2,
  },
  {
    name: "Royal Bridal",
    price: 6500000,
    desc: "Harga contoh. Trial, akad, retouch resepsi, dan pendampingan sampai acara selesai.",
    features: ["Trial makeup termasuk", "Makeup akad + retouch resepsi", "Hairdo / hijabdo dua look", "Makeup 2 pendamping", "Pendampingan hingga acara selesai", "Touch-up kit eksklusif"],
    featured: 0,
    sort: 3,
  },
];

const SEED_ADDONS = [
  ["Retouch resepsi", 500000],
  ["Makeup pendamping", 350000],
  ["Hairdo/hijabdo pendamping", 150000],
  ["Softlens premium", 100000],
];

const SEED_PORTFOLIO = [
  [9787664, "Akad"],
  [30723898, "Hijab"],
  [10194023, "Resepsi"],
  [8857147, "Prewedding"],
  [12898461, "Hijab"],
  [10074791, "Resepsi"],
  [13795806, "Wisuda"],
  [31888305, "Prewedding"],
  [33998901, "Akad"],
  [3285177, "Adat"],
  [10258452, "Hijab"],
  [10074823, "Wisuda"],
];

const SEED_TESTIMONIALS = [
  ["Contoh — Rani", "Ini testimoni contoh, bukan kata pengantin asli. Ganti dengan testimoni asli dari panel admin.", "Testimoni contoh, ganti dari admin"],
  ["Contoh — Sinta", "Ini testimoni contoh, bukan kata pengantin asli. Ganti dengan testimoni asli dari panel admin.", "Testimoni contoh, ganti dari admin"],
  ["Contoh — Dewi", "Ini testimoni contoh, bukan kata pengantin asli. Ganti dengan testimoni asli dari panel admin.", "Testimoni contoh, ganti dari admin"],
];

const SEED_FAQS = [
  ["Berapa lama sebelum hari H sebaiknya booking?", "Sebaiknya 1–3 bulan sebelum hari H, terutama untuk tanggal akhir pekan. Anda bisa tahan tanggal 24 jam tanpa DP dari website ini. Tanggal resmi terkunci setelah DP dikonfirmasi Farida."],
  ["Apakah tersedia trial makeup?", "Tersedia. Biaya trial bisa mengurangi DP paket Anda. Ketentuannya tanyakan ke Farida."],
  ["Bagaimana sistem DP dan pelunasan?", "Tanggal resmi terkunci setelah DP dikonfirmasi Farida. Pelunasan paling lambat hari H sebelum makeup dimulai."],
  ["Apakah bisa makeup untuk pendamping dan keluarga?", "Bisa. Tambahkan pendamping yang ikut makeup saat booking."],
  ["Area mana saja yang dilayani?", "Area layanan tercantum di website. Lokasi di luar area, tanyakan dulu lewat WhatsApp."],
];

async function seedIfEmpty(db) {
  const seeded = await qFirst(db, "SELECT v FROM settings WHERE k = '__seeded'");
  if (seeded) return;
  const settingsCount = await qFirst(db, "SELECT COUNT(*) AS c FROM settings");
  if (!settingsCount || settingsCount.c === 0) {
    for (const [k, v] of Object.entries(SEED_SETTINGS)) {
      await qRun(db, "INSERT OR IGNORE INTO settings (k, v) VALUES (?, ?)", k, v);
    }
  }

  const pkgCount = await qFirst(db, "SELECT COUNT(*) AS c FROM packages");
  if (!pkgCount || pkgCount.c === 0) {
    for (const p of SEED_PACKAGES) {
      await qRun(
        db,
        "INSERT INTO packages (name, price, desc, features, featured, active, sort) VALUES (?, ?, ?, ?, ?, 1, ?)",
        p.name, p.price, p.desc, JSON.stringify(p.features), p.featured, p.sort
      );
    }
  }

  const addonCount = await qFirst(db, "SELECT COUNT(*) AS c FROM addons");
  if (!addonCount || addonCount.c === 0) {
    for (const [name, price] of SEED_ADDONS) {
      await qRun(db, "INSERT INTO addons (name, price, active) VALUES (?, ?, 1)", name, price);
    }
  }

  const portfolioCount = await qFirst(db, "SELECT COUNT(*) AS c FROM portfolio");
  if (!portfolioCount || portfolioCount.c === 0) {
    let sort = 1;
    for (const [id, category] of SEED_PORTFOLIO) {
      const img = `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=900`;
      await qRun(
        db,
        "INSERT INTO portfolio (title, category, img, active, sort) VALUES (?, ?, ?, 1, ?)",
        `Look contoh — ${category}`, category, img, sort++
      );
    }
  }

  const testiCount = await qFirst(db, "SELECT COUNT(*) AS c FROM testimonials");
  if (!testiCount || testiCount.c === 0) {
    for (const [name, text, event] of SEED_TESTIMONIALS) {
      await qRun(db, "INSERT INTO testimonials (name, text, event, active) VALUES (?, ?, ?, 1)", name, text, event);
    }
  }

  const faqCount = await qFirst(db, "SELECT COUNT(*) AS c FROM faqs");
  if (!faqCount || faqCount.c === 0) {
    for (const [q, a] of SEED_FAQS) {
      await qRun(db, "INSERT INTO faqs (q, a, active) VALUES (?, ?, 1)", q, a);
    }
  }
  // referrals sengaja kosong.
  // Seed hanya sekali: konten contoh yang dihapus admin tidak bangkit lagi.
  await qRun(db, "INSERT OR REPLACE INTO settings (k, v) VALUES ('__seeded', '1')");
  // Paket bawaan: pendamping termasuk sesuai fitur.
  await qRun(db, "UPDATE packages SET included_companions = 1 WHERE name = 'Signature' AND COALESCE(included_companions,0) = 0");
  await qRun(db, "UPDATE packages SET included_companions = 2 WHERE name LIKE 'Royal%' AND COALESCE(included_companions,0) = 0");
}

const schemaReady = new WeakMap();
function ensureSchema(db) {
  let p = schemaReady.get(db);
  if (!p) {
    p = (async () => {
      for (const stmt of SCHEMA) await qRun(db, stmt);
      for (const alter of [
        "ALTER TABLE packages ADD COLUMN included_companions INTEGER DEFAULT 0",
        "ALTER TABLE bookings ADD COLUMN admin_notes TEXT DEFAULT ''",
        "CREATE INDEX IF NOT EXISTS idx_bookings_date_status ON bookings(date, status)",
        "CREATE INDEX IF NOT EXISTS idx_holds_date_status ON holds(date, status, expires_at)",
        "CREATE INDEX IF NOT EXISTS idx_leads_referral ON leads(referral_code)",
        "CREATE INDEX IF NOT EXISTS idx_login_ip_ts ON login_attempts(ip, ts)",
        "CREATE INDEX IF NOT EXISTS idx_rate_ip_endpoint_ts ON rate_limits(ip, endpoint, ts)",
      ]) { try { await qRun(db, alter); } catch (_) { /* kolom sudah ada */ } }
      await seedIfEmpty(db);
    })();
    schemaReady.set(db, p);
    p.catch(() => schemaReady.delete(db));
  }
  return p;
}

// ---------------------------------------------------------------------------
// Settings & data publik
// ---------------------------------------------------------------------------

async function getSettings(db) {
  const rows = await qAll(db, "SELECT k, v FROM settings");
  const raw = { ...SEED_SETTINGS };
  for (const r of rows) raw[r.k] = r.v ?? "";
  return {
    whatsapp: raw.whatsapp || "",
    instagram: raw.instagram || "",
    area: raw.area || "",
    tagline: raw.tagline || "",
    trial_credit: Math.min(MAX_MONEY, Math.max(0, toInt(raw.trial_credit, 750000))),
    trial_active: raw.trial_active === "1" || raw.trial_active === "true",
    dp_percent: Math.min(100, Math.max(0, toInt(raw.dp_percent, 30))),
    bridal_circle_text: raw.bridal_circle_text || "",
    companion_price: Math.min(MAX_MONEY, Math.max(0, toInt(raw.companion_price, COMPANION_PRICE))),
    hero_img: raw.hero_img || "",
    hero_secondary_img: raw.hero_secondary_img || "",
  };
}

function parseFeatures(v) {
  if (Array.isArray(v)) return v;
  try {
    const parsed = JSON.parse(v || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function shapePackage(p) {
  return { ...p, price: toInt(p.price), featured: toInt(p.featured), active: toInt(p.active), sort: toInt(p.sort), included_companions: toInt(p.included_companions), features: parseFeatures(p.features) };
}

async function needsSetup(db) {
  const row = await qFirst(db, "SELECT id FROM admin_auth WHERE id = 1");
  return !row;
}

async function handleSite(db) {
  const [settings, packages, addons, portfolio, testimonials, faqs, blocked, booked, held, setup] = await Promise.all([
    getSettings(db),
    qAll(db, "SELECT * FROM packages WHERE active = 1 ORDER BY sort ASC, id ASC"),
    qAll(db, "SELECT * FROM addons WHERE active = 1 ORDER BY id ASC"),
    qAll(db, "SELECT * FROM portfolio WHERE active = 1 ORDER BY sort ASC, id ASC"),
    qAll(db, "SELECT * FROM testimonials WHERE active = 1 ORDER BY id ASC"),
    qAll(db, "SELECT * FROM faqs WHERE active = 1 ORDER BY id ASC"),
    qAll(db, "SELECT date FROM blocked_dates ORDER BY date ASC"),
    qAll(db, "SELECT DISTINCT date FROM bookings WHERE status != 'Batal' ORDER BY date ASC"),
    qAll(db, "SELECT DISTINCT date FROM holds WHERE status = 'active' AND expires_at > ? ORDER BY date ASC", Date.now()),
    needsSetup(db),
  ]);
  return json({
    ok: true,
    settings,
    packages: packages.map(shapePackage),
    addons,
    portfolio,
    testimonials,
    faqs,
    availability: {
      blocked: blocked.map((r) => r.date),
      booked: booked.map((r) => r.date),
      held: held.map((r) => r.date),
    },
    needs_setup: setup,
  });
}

// ---------------------------------------------------------------------------
// Validasi booking / hold / lead
// ---------------------------------------------------------------------------

async function parseJsonBody(request) {
  const ct = (request.headers.get("content-type") || "").toLowerCase();
  if (!ct.includes("application/json")) return { error: err("Format data tidak valid.", 415) };
  const len = Number(request.headers.get("content-length") || 0);
  if (len > MAX_BODY_BYTES) return { error: err("Ukuran data terlalu besar.", 413) };
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return { error: err("Ukuran data terlalu besar.", 413) };
  if (!text.trim()) return { body: {} };
  try {
    const body = JSON.parse(text);
    if (!body || typeof body !== "object" || Array.isArray(body)) return { error: err("Format data tidak valid.") };
    return { body };
  } catch (_) {
    return { error: err("Format data tidak valid.") };
  }
}

function validatePersonDate(body) {
  const name = cleanStr(body.name, 120);
  const whatsapp = normalizeWhatsapp(body.whatsapp);
  const date = cleanStr(body.date, 10);
  if (name.length < 2) return { error: err("Nama wajib diisi (minimal 2 karakter).") };
  if (!validWhatsapp(whatsapp)) return { error: err("Nomor WhatsApp tidak valid.") };
  if (!isValidDateStr(date)) return { error: err("Tanggal tidak valid.") };
  if (date < todayWita()) return { error: err("Tanggal tidak boleh di masa lalu.") };
  if (date > todayWita(730)) return { error: err("Tanggal terlalu jauh. Maksimal 2 tahun dari sekarang, silakan konsultasi ke owner.") };
  return { name, whatsapp, date };
}

async function resolveReferral(db, rawCode) {
  const code = cleanStr(rawCode, 64);
  if (!code) return { code: "" };
  const row = await qFirst(db, "SELECT code FROM referrals WHERE code = ? COLLATE NOCASE AND active = 1", code);
  if (!row) return { error: err("Kode referral tidak valid") };
  return { code: row.code };
}

async function dateConflict(db, date, whatsapp) {
  await qRun(db, "UPDATE holds SET status = 'expired' WHERE status = 'active' AND expires_at <= ?", Date.now());
  // Booking baru tanpa DP lebih dari 3 hari otomatis lepas agar tanggal tidak terkunci selamanya.
  await qRun(db, "UPDATE bookings SET status = 'Batal' WHERE status = 'Baru' AND COALESCE(dp_paid,0) = 0 AND created_at < ?",
    new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString());
  const blocked = await qFirst(db, "SELECT id FROM blocked_dates WHERE date = ?", date);
  if (blocked) return "Tanggal tersebut tidak tersedia.";
  const booked = await qFirst(db, "SELECT id FROM bookings WHERE date = ? AND status != 'Batal'", date);
  if (booked) return "Tanggal tersebut sudah terbooking.";
  const hold = await qFirst(
    db,
    "SELECT id, whatsapp FROM holds WHERE date = ? AND status = 'active' AND expires_at > ?",
    date, Date.now()
  );
  if (hold && hold.whatsapp !== whatsapp) return "Tanggal tersebut sedang ditahan pelanggan lain.";
  return null;
}

async function resolvePackage(db, body) {
  const idRaw = body.package_id ?? body.packageId ?? null;
  if (idRaw !== null && idRaw !== "" && Number.isFinite(Number(idRaw))) {
    const pkg = await qFirst(db, "SELECT * FROM packages WHERE id = ? AND active = 1", toInt(idRaw));
    if (pkg) return pkg;
  }
  const nameRaw = cleanStr(body.package_name ?? body.packageName ?? (typeof body.package === "string" ? body.package : ""), 200);
  if (nameRaw) {
    const pkg = await qFirst(db, "SELECT * FROM packages WHERE name = ? COLLATE NOCASE AND active = 1", nameRaw);
    if (pkg) return pkg;
  }
  if (typeof body.package === "number") {
    const pkg = await qFirst(db, "SELECT * FROM packages WHERE id = ? AND active = 1", toInt(body.package));
    if (pkg) return pkg;
  }
  return null;
}

async function resolveAddons(db, raw) {
  if (!Array.isArray(raw) || raw.length === 0) return [];
  const active = await qAll(db, "SELECT * FROM addons WHERE active = 1");
  const selected = [];
  const seen = new Set();
  for (const item of raw.slice(0, 50)) {
    let match = null;
    if (typeof item === "number" || (typeof item === "string" && /^\d+$/.test(item.trim()))) {
      match = active.find((a) => a.id === toInt(item));
    } else if (typeof item === "string") {
      match = active.find((a) => a.name.toLowerCase() === item.trim().toLowerCase());
    } else if (item && typeof item === "object") {
      if (item.id !== undefined) match = active.find((a) => a.id === toInt(item.id));
      if (!match && item.name) match = active.find((a) => a.name.toLowerCase() === String(item.name).trim().toLowerCase());
    }
    if (match && !seen.has(match.id)) {
      seen.add(match.id);
      selected.push({ id: match.id, name: match.name, price: toInt(match.price) });
    }
  }
  return selected;
}

async function uniqueCode(db, table, prefix) {
  // table berasal dari konstanta internal, bukan input pengguna.
  for (let i = 0; i < 20; i++) {
    const code = randomCode(prefix);
    const exists = await qFirst(db, `SELECT id FROM ${table} WHERE code = ?`, code);
    if (!exists) return code;
  }
  return randomCode(prefix) + randomHex(2).toUpperCase();
}

async function createLead(db, { name, whatsapp, source, context, referral_code }) {
  await qRun(
    db,
    "INSERT INTO leads (name, whatsapp, source, context, referral_code, status, follow_up_at, notes, created_at) VALUES (?, ?, ?, ?, ?, 'Baru', ?, '', ?)",
    name, whatsapp, source, cleanStr(context, 1000), referral_code || "", todayWita(1), nowIso()
  );
}

async function rateLimit(db, request, endpoint, max, windowMs) {
  const ip = clientIp(request);
  const since = Date.now() - windowMs;
  await qRun(db, "DELETE FROM rate_limits WHERE ts < ?", Date.now() - 24 * 60 * 60 * 1000);
  // Atomik: cek+catat dalam satu statement agar request paralel tidak bisa
  // sama-sama lolos sebelum salah satunya tercatat.
  const res = await qRun(
    db,
    `INSERT INTO rate_limits (ip, endpoint, ts)
     SELECT ?, ?, ? WHERE (SELECT COUNT(*) FROM rate_limits WHERE ip = ? AND endpoint = ? AND ts > ?) < ?`,
    ip, endpoint, Date.now(), ip, endpoint, since, max
  );
  if (!res?.meta || res.meta.changes === 0)
    return err("Terlalu banyak permintaan. Silakan coba lagi nanti atau hubungi owner.", 429);
  return null;
}

async function handleBooking(db, body) {
  const person = validatePersonDate(body);
  if (person.error) return person.error;
  const { name, whatsapp, date } = person;

  const pkg = await resolvePackage(db, body);
  if (!pkg) return err("Paket tidak ditemukan.");

  const referral = await resolveReferral(db, body.referral_code ?? body.referralCode ?? body.referral);
  if (referral.error) return referral.error;

  const conflict = await dateConflict(db, date, whatsapp);
  if (conflict) return err(conflict, 409);

  // Satu nomor tidak boleh mengunci banyak tanggal dengan booking belum ber-DP.
  const unpaid = await qFirst(
    db,
    "SELECT COUNT(*) AS c FROM bookings WHERE whatsapp = ? AND status = 'Baru' AND COALESCE(dp_paid,0) = 0",
    whatsapp
  );
  if (unpaid && unpaid.c >= MAX_UNPAID_BOOKINGS_PER_WA)
    return err("Anda sudah memiliki beberapa booking yang menunggu konfirmasi. Silakan hubungi owner melalui WhatsApp.", 429);

  const companionsRaw = Number(body.companions || 0);
  if (!Number.isFinite(companionsRaw) || companionsRaw < 0 || companionsRaw > 30) return err("Jumlah pendamping maksimal 30 orang.");
  const companions = Math.round(companionsRaw);
  const addons = await resolveAddons(db, body.addons ?? body.addon_ids ?? body.addonIds);
  const settings = await getSettings(db);
  const trial = body.trial === true || body.trial === 1 || body.trial === "1" || body.trial === "true" ? 1 : 0;

  const billableCompanions = Math.max(0, companions - toInt(pkg.included_companions));
  const estimate =
    toInt(pkg.price) + billableCompanions * settings.companion_price + addons.reduce((sum, a) => sum + a.price, 0);
  const grossDp = Math.round((estimate * settings.dp_percent) / 100);
  // Kredit trial tidak membuat DP nol: DP minimum Rp100.000 (atau sebesar DP bila lebih kecil).
  const appliedTrialCredit = trial && settings.trial_active
    ? Math.min(settings.trial_credit, Math.max(0, grossDp - Math.min(100000, grossDp))) : 0;
  const dpDue = grossDp - appliedTrialCredit;

  const code = await uniqueCode(db, "bookings", "FB-");
  try {
  await qRun(
    db,
    `INSERT INTO bookings (code, name, whatsapp, date, package_id, package_name, look, companions, addons, trial, referral_code, notes, estimate, dp_due, dp_paid, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'Baru', ?)`,
    code, name, whatsapp, date, pkg.id, pkg.name, cleanStr(body.look, 200), companions,
    JSON.stringify(addons), trial, referral.code, cleanStr(body.notes, 1000), estimate, dpDue, nowIso()
  );
  } catch (e) {
    if (String(e?.message || e).toLowerCase().includes("unique")) return err("Tanggal tersebut baru saja terbooking pelanggan lain.", 409);
    throw e;
  }

  // Konversi hold aktif milik sendiri pada tanggal yang sama.
  await qRun(
    db,
    "UPDATE holds SET status = 'converted' WHERE date = ? AND whatsapp = ? AND status = 'active' AND expires_at > ?",
    date, whatsapp, Date.now()
  );

  await createLead(db, {
    name, whatsapp, source: "booking",
    context: `Booking ${code} — ${pkg.name} — ${date}`,
    referral_code: referral.code,
  });
  await audit(db, "booking", `${code} ${pkg.name} ${date}`);
  return json({ ok: true, code, estimate, dp_due: dpDue, trial_credit: appliedTrialCredit });
}

async function handleHold(db, body) {
  const person = validatePersonDate(body);
  if (person.error) return person.error;
  const { name, whatsapp, date } = person;

  const pkg = await resolvePackage(db, body);
  if (!pkg) return err("Paket tidak ditemukan. Silakan pilih paket yang tersedia.");
  const packageName = pkg.name;

  const referral = await resolveReferral(db, body.referral_code ?? body.referralCode ?? body.referral);
  if (referral.error) return referral.error;

  const conflict = await dateConflict(db, date, whatsapp);
  if (conflict) return err(conflict, 409);

  // Hold aktif milik sendiri: kembalikan yang sudah ada (idempotent).
  const own = await qFirst(
    db,
    "SELECT code, expires_at FROM holds WHERE date = ? AND whatsapp = ? AND status = 'active' AND expires_at > ?",
    date, whatsapp, Date.now()
  );
  if (own) return json({ ok: true, code: own.code, expires_at: own.expires_at });

  const activeHolds = await qFirst(
    db,
    "SELECT COUNT(*) AS c FROM holds WHERE whatsapp = ? AND status = 'active' AND expires_at > ?",
    whatsapp, Date.now()
  );
  if (activeHolds && activeHolds.c >= MAX_ACTIVE_HOLDS_PER_WA)
    return err("Anda sudah menahan beberapa tanggal. Selesaikan booking atau hubungi owner melalui WhatsApp.", 429);

  const code = await uniqueCode(db, "holds", "FBH-");
  const expiresAt = Date.now() + HOLD_MS;
  try {
    await qRun(
      db,
      "INSERT INTO holds (code, name, whatsapp, date, package_name, expires_at, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'active', ?)",
      code, name, whatsapp, date, packageName, expiresAt, nowIso()
    );
  } catch (e) {
    if (String(e?.message || e).toLowerCase().includes("unique")) return err("Tanggal tersebut sedang ditahan pelanggan lain.", 409);
    throw e;
  }
  await createLead(db, {
    name, whatsapp, source: "hold",
    context: `Hold ${code} — ${packageName} — ${date}`,
    referral_code: referral.code,
  });
  await audit(db, "hold", `${code} ${packageName} ${date}`);
  return json({ ok: true, code, expires_at: expiresAt });
}

async function handleLead(db, body) {
  const name = cleanStr(body.name, 120);
  const whatsapp = normalizeWhatsapp(body.whatsapp);
  if (name.length < 2) return err("Nama wajib diisi (minimal 2 karakter).");
  if (!validWhatsapp(whatsapp)) return err("Nomor WhatsApp tidak valid.");
  const referral = await resolveReferral(db, body.referral_code ?? body.referralCode ?? body.referral);
  if (referral.error) return referral.error;
  const recentLeads = await qFirst(
    db,
    "SELECT COUNT(*) AS c FROM leads WHERE whatsapp = ? AND created_at > ?",
    whatsapp, new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  );
  if (recentLeads && recentLeads.c >= MAX_LEADS_PER_WA_PER_DAY)
    return err("Terlalu banyak permintaan. Silakan hubungi owner melalui WhatsApp.", 429);
  await createLead(db, {
    name, whatsapp,
    source: cleanStr(body.source, 64) || "website",
    context: cleanStr(body.context, 1000),
    referral_code: referral.code,
  });
  return json({ ok: true });
}

async function handleStatus(db, codeRaw, whatsappRaw) {
  const code = cleanStr(codeRaw, 64);
  const whatsapp = normalizeWhatsapp(whatsappRaw);
  if (!code || !validWhatsapp(whatsapp)) return err("Kode dan nomor WhatsApp wajib diisi dengan benar.");

  const booking = await qFirst(db, "SELECT * FROM bookings WHERE code = ? COLLATE NOCASE AND whatsapp = ?", code, whatsapp);
  if (booking) {
    return json({
      ok: true, type: "booking", code: booking.code, status: booking.status, date: booking.date,
      package_name: booking.package_name, estimate: toInt(booking.estimate), dp_due: toInt(booking.dp_due),
      dp_paid: toInt(booking.dp_paid), expires_at: null,
    });
  }
  const hold = await qFirst(db, "SELECT * FROM holds WHERE code = ? COLLATE NOCASE AND whatsapp = ?", code, whatsapp);
  if (hold) {
    const status = hold.status === "active" && hold.expires_at <= Date.now() ? "expired" : hold.status;
    return json({
      ok: true, type: "hold", code: hold.code, status, date: hold.date,
      package_name: hold.package_name, estimate: null, dp_due: null, dp_paid: null,
      expires_at: hold.expires_at,
    });
  }
  return err("Data tidak ditemukan. Periksa kode dan nomor WhatsApp Anda.", 404);
}

// ---------------------------------------------------------------------------
// Auth admin
// ---------------------------------------------------------------------------

function clientIp(request) {
  return request.headers.get("cf-connecting-ip") || "unknown";
}

function parseCookies(request) {
  const header = request.headers.get("cookie") || "";
  const out = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx > 0) out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return out;
}

async function createSession(db) {
  const token = randomHex(32);
  const csrf = randomHex(32);
  const tokenHash = await sha256Hex(token);
  const expires = Date.now() + SESSION_MAX_AGE * 1000;
  await qRun(db, "INSERT INTO sessions (token_hash, csrf, expires) VALUES (?, ?, ?)", tokenHash, csrf, expires);
  const cookie = `${SESSION_COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_MAX_AGE}`;
  return { csrf, cookie };
}

async function getSession(db, request) {
  const token = parseCookies(request)[SESSION_COOKIE];
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const session = await qFirst(db, "SELECT token_hash, csrf, expires FROM sessions WHERE token_hash = ?", tokenHash);
  if (!session) return null;
  if (session.expires <= Date.now()) {
    await qRun(db, "DELETE FROM sessions WHERE token_hash = ?", tokenHash);
    return null;
  }
  return session;
}

async function handleSetup(db, body) {
  if (!(await needsSetup(db))) return err("Admin sudah dibuat. Silakan masuk.", 409);
  const password = String(body.password ?? "");
  if (password.length < 10) return err("Kata sandi minimal 10 karakter.");
  if (password.length > 128) return err("Kata sandi maksimal 128 karakter.");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iter = 100000;
  const hash = await hashPassword(password, salt, iter);
  try {
    await qRun(
      db,
      "INSERT INTO admin_auth (id, hash, salt, iter, created_at) VALUES (1, ?, ?, ?, ?)",
      hash, bytesToBase64(salt), iter, nowIso()
    );
  } catch (e) {
    if (String(e?.message || e).toLowerCase().includes("unique") || String(e?.message || e).toLowerCase().includes("constraint"))
      return err("Admin sudah dibuat. Silakan masuk.", 409);
    throw e;
  }
  await audit(db, "setup", "Admin pertama dibuat");
  const session = await createSession(db);
  return json({ ok: true, csrf: session.csrf }, 200, { "Set-Cookie": session.cookie });
}

async function handleLogin(db, request, body) {
  const ip = clientIp(request);
  const auth = await qFirst(db, "SELECT hash, salt, iter FROM admin_auth WHERE id = 1");
  if (!auth) return err("Admin belum dibuat. Lakukan setup terlebih dahulu.", 409);

  const password = String(body.password ?? "");
  if (password.length > 128) return err("Kata sandi salah.", 401);

  // Reservasi percobaan secara atomik SEBELUM verifikasi PBKDF2 yang lambat,
  // agar banyak request paralel tidak bisa melewati batas 8 gagal/15 menit.
  // Baris reservasi berstatus gagal; diubah menjadi sukses bila kata sandi benar.
  const since = Date.now() - 15 * 60 * 1000;
  await qRun(db, "DELETE FROM login_attempts WHERE ts < ?", Date.now() - 30 * 24 * 60 * 60 * 1000);
  await qRun(db, "DELETE FROM sessions WHERE expires <= ?", Date.now());
  const reserved = await qRun(
    db,
    `INSERT INTO login_attempts (ip, ts, ok)
     SELECT ?, ?, 0 WHERE (SELECT COUNT(*) FROM login_attempts WHERE ip = ? AND ok = 0 AND ts > ?) < 8`,
    ip, Date.now(), ip, since
  );
  if (!reserved?.meta || reserved.meta.changes === 0)
    return err("Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit.", 429);

  const computed = await hashPassword(password, base64ToBytes(auth.salt), toInt(auth.iter, 100000));
  const ok = timingSafeEqual(computed, auth.hash);
  if (!ok) return err("Kata sandi salah.", 401);
  if (reserved.meta.last_row_id)
    await qRun(db, "UPDATE login_attempts SET ok = 1 WHERE id = ?", reserved.meta.last_row_id);

  await audit(db, "login", `Login admin dari ${ip}`);
  const session = await createSession(db);
  return json({ ok: true, csrf: session.csrf }, 200, { "Set-Cookie": session.cookie });
}

async function handleMe(db, request) {
  const [setup, session] = await Promise.all([needsSetup(db), getSession(db, request)]);
  return json({ ok: true, needs_setup: setup, authenticated: !!session, csrf: session ? session.csrf : null });
}

// ---------------------------------------------------------------------------
// Admin data & mutasi
// ---------------------------------------------------------------------------

async function handleAdminData(db) {
  const [settings, packages, addons, portfolio, testimonials, faqs, referrals, blocked, bookings, holds, leads, auditLog] =
    await Promise.all([
      getSettings(db),
      qAll(db, "SELECT * FROM packages ORDER BY sort ASC, id ASC"),
      qAll(db, "SELECT * FROM addons ORDER BY id ASC"),
      qAll(db, "SELECT * FROM portfolio ORDER BY sort ASC, id ASC"),
      qAll(db, "SELECT * FROM testimonials ORDER BY id ASC"),
      qAll(db, "SELECT * FROM faqs ORDER BY id ASC"),
      qAll(
        db,
        `SELECT r.*,
           (SELECT COUNT(*) FROM leads WHERE referral_code = r.code) AS lead_count,
           (SELECT COUNT(*) FROM bookings WHERE referral_code = r.code) AS booking_count
         FROM referrals r ORDER BY r.id ASC`
      ),
      qAll(db, "SELECT * FROM blocked_dates ORDER BY date ASC"),
      qAll(db, "SELECT * FROM bookings ORDER BY id DESC"),
      qAll(db, "SELECT * FROM holds ORDER BY id DESC"),
      qAll(db, "SELECT * FROM leads ORDER BY id DESC"),
      qAll(db, "SELECT * FROM audit_log ORDER BY id DESC LIMIT 50"),
    ]);
  return json({
    ok: true,
    settings,
    packages: packages.map(shapePackage),
    addons,
    portfolio,
    testimonials,
    faqs,
    referrals,
    blocked_dates: blocked,
    blocked,
    bookings: bookings.map((b) => ({ ...b, addons: parseFeatures(b.addons) })),
    holds,
    leads,
    audit_log: auditLog,
    audit: auditLog,
  });
}

// Whitelist kolom per entity; nama tabel/kolom hanya dari konstanta ini.
const ENTITIES = {
  package: { table: "packages", columns: ["name", "price", "desc", "features", "featured", "active", "sort", "included_companions"] },
  addon: { table: "addons", columns: ["name", "price", "active"] },
  portfolio: { table: "portfolio", columns: ["title", "category", "img", "active", "sort"] },
  testimonial: { table: "testimonials", columns: ["name", "text", "event", "active"] },
  faq: { table: "faqs", columns: ["q", "a", "active"] },
  referral: { table: "referrals", columns: ["code", "name", "type", "active"] },
  blocked: { table: "blocked_dates", columns: ["date", "note"] },
};

const INT_COLUMNS = new Set(["price", "sort", "included_companions"]);
const BOOL_COLUMNS = new Set(["featured", "active"]);

function coerceColumn(col, value) {
  if (col === "price") return Math.min(MAX_MONEY, Math.max(0, toInt(value, 0)));
  if (col === "included_companions") return Math.min(30, Math.max(0, toInt(value, 0)));
  if (INT_COLUMNS.has(col)) return Math.max(0, toInt(value, 0));
  if (BOOL_COLUMNS.has(col)) return toBoolInt(value, col === "active" ? 1 : 0);
  if (col === "features") {
    if (Array.isArray(value)) return JSON.stringify(value.slice(0, 30).map((v) => cleanStr(v, 300)).filter(Boolean));
    return JSON.stringify(parseFeatures(value).slice(0, 30).map((v) => cleanStr(v, 300)).filter(Boolean));
  }
  if (col === "code") return cleanStr(value, 64).toUpperCase();
  if (col === "img") return cleanStr(value, 1000);
  return cleanStr(value, 2000);
}

async function handleAdminSave(db, body) {
  const entity = cleanStr(body.entity, 32);
  const item = body.item && typeof body.item === "object" ? body.item : null;
  if (!item) return err("Data item tidak valid.");

  if (entity === "settings") {
    // Validasi SEMUA dulu, baru tulis: kegagalan satu kolom tidak boleh
    // meninggalkan pengaturan tersimpan sebagian.
    const pending = [];
    for (const key of SETTINGS_KEYS) {
      if (!(key in item)) continue;
      let value;
      if (key === "trial_credit" || key === "companion_price") {
        const amount = toInt(item[key], 0);
        if (amount < 0 || amount > MAX_MONEY) return err("Nominal pengaturan tidak wajar. Periksa kembali angkanya.");
        value = String(amount);
      }
      else if (key === "dp_percent") value = String(Math.min(100, Math.max(0, toInt(item[key], 30))));
      else if (key === "trial_active") value = toBoolInt(item[key], 1) ? "1" : "0";
      else if (key === "whatsapp") {
        value = normalizeWhatsapp(item[key]);
        if (value && !validWhatsapp(value)) return err("Nomor WhatsApp owner tidak valid. Contoh: 081234567890.");
      } else if (key === "instagram") {
        value = cleanStr(item[key], 200).replace(/^@/, "");
        if (value && !/^[A-Za-z0-9._]{1,60}$/.test(value.replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/\/$/, "")))
          return err("Instagram tidak valid. Isi username saja, contoh: farida.bridal");
      } else if (key === "hero_img" || key === "hero_secondary_img") {
        value = cleanStr(item[key], 1000);
        if (value && !/^(\/img\/[A-Za-z0-9_-]{1,64}|https:\/\/)/.test(value))
          return err("URL foto hero harus diawali https:// atau hasil unggahan.");
      }
      else value = cleanStr(item[key], 1000);
      pending.push([key, value]);
    }
    for (const [key, value] of pending) {
      await qRun(
        db,
        "INSERT INTO settings (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v",
        key, value
      );
    }
    await audit(db, "save", "settings");
    return json({ ok: true });
  }

  const def = ENTITIES[entity];
  if (!def) return err("Entity tidak dikenal.");

  const cols = def.columns.filter((c) => c in item);
  if (cols.length === 0) return err("Tidak ada kolom yang dapat disimpan.");

  // Validasi ringan per entity.
  if (entity === "blocked" && "date" in item && !isValidDateStr(cleanStr(item.date, 10))) {
    return err("Tanggal tidak valid.");
  }
  if (entity === "referral" && "code" in item && !/^[A-Za-z0-9_-]{2,64}$/.test(cleanStr(item.code, 64))) {
    return err("Kode referral hanya boleh huruf, angka, strip, atau garis bawah (2–64 karakter).");
  }
  if ((entity === "package" || entity === "addon") && "name" in item && cleanStr(item.name, 200).length < 2)
    return err("Nama wajib diisi.");
  if ((entity === "package" || entity === "addon") && "price" in item && toInt(item.price) <= 0)
    return err("Harga harus lebih dari Rp0.");
  if ((entity === "package" || entity === "addon") && "price" in item && toInt(item.price) > MAX_MONEY)
    return err("Harga tidak wajar. Periksa kembali angkanya.");
  if (entity === "portfolio" && "title" in item && cleanStr(item.title, 200).length < 2)
    return err("Judul foto wajib diisi.");
  if (entity === "portfolio" && "img" in item && item.img &&
      !/^(\/img\/|https:\/\/)/.test(cleanStr(item.img, 1000)))
    return err("URL foto harus diawali https:// atau hasil unggahan.");

  const values = cols.map((c) => coerceColumn(c, item[c]));
  const id = item.id !== undefined && item.id !== null && item.id !== "" ? toInt(item.id) : null;

  try {
    if (id) {
      const existing = await qFirst(db, `SELECT id FROM ${def.table} WHERE id = ?`, id);
      if (!existing) return err("Data tidak ditemukan.", 404);
      const assignments = cols.map((c) => `${c} = ?`).join(", ");
      await qRun(db, `UPDATE ${def.table} SET ${assignments} WHERE id = ?`, ...values, id);
      await audit(db, "save", `${entity} #${id}`);
      return json({ ok: true, id });
    }
    // Default untuk kolom yang tidak dikirim saat insert.
    const insertCols = [...cols];
    const insertValues = [...values];
    for (const col of def.columns) {
      if (insertCols.includes(col)) continue;
      insertCols.push(col);
      insertValues.push(col === "active" ? 1 : INT_COLUMNS.has(col) || BOOL_COLUMNS.has(col) ? 0 : col === "features" ? "[]" : "");
    }
    const placeholders = insertCols.map(() => "?").join(", ");
    const res = await qRun(db, `INSERT INTO ${def.table} (${insertCols.join(", ")}) VALUES (${placeholders})`, ...insertValues);
    const newId = res?.meta?.last_row_id ?? null;
    await audit(db, "save", `${entity} baru #${newId ?? ""}`);
    return json({ ok: true, id: newId });
  } catch (e) {
    if (String(e?.message || e).toLowerCase().includes("unique")) {
      return err("Data dengan nilai unik tersebut sudah ada.", 409);
    }
    throw e;
  }
}

// Data client boleh dihapus admin (purge data palsu / permintaan client),
// tetapi tidak boleh dibuat/diubah lewat endpoint save generik.
const DELETE_ONLY_ENTITIES = { booking: "bookings", lead: "leads", hold: "holds" };

async function handleAdminDelete(db, body) {
  const entity = cleanStr(body.entity, 32);
  const table = ENTITIES[entity]?.table || DELETE_ONLY_ENTITIES[entity];
  if (!table) return err("Entity tidak dikenal.");
  const id = toInt(body.id, 0);
  if (!id) return err("ID tidak valid.");
  const existing = await qFirst(db, `SELECT * FROM ${table} WHERE id = ?`, id);
  if (!existing) return err("Data tidak ditemukan.", 404);
  await qRun(db, `DELETE FROM ${table} WHERE id = ?`, id);
  if (entity === "portfolio" && existing.img && String(existing.img).startsWith("/img/")) {
    // Jangan hapus foto yang masih dipakai hero atau item portofolio lain.
    const imgPath = String(existing.img);
    const stillUsed = await qFirst(
      db,
      `SELECT id FROM portfolio WHERE img = ?
       UNION ALL SELECT 1 AS id FROM settings WHERE k IN ('hero_img', 'hero_secondary_img') AND v = ? LIMIT 1`,
      imgPath, imgPath
    );
    if (!stillUsed) await qRun(db, "DELETE FROM images WHERE id = ?", imgPath.slice(5));
  }
  await audit(db, "delete", `${entity} #${id}`);
  return json({ ok: true });
}

async function handleAdminBooking(db, body) {
  const id = toInt(body.id, 0);
  if (!id) return err("ID tidak valid.");
  const existing = await qFirst(db, "SELECT * FROM bookings WHERE id = ?", id);
  if (!existing) return err("Booking tidak ditemukan.", 404);
  if ("dp_paid" in body && toInt(body.dp_paid) > toInt(existing.estimate))
    return err("DP dibayar tidak boleh melebihi estimasi total.");
  if ("status" in body && existing.status === "Batal" && body.status !== "Batal") {
    const conflict = await dateConflict(db, existing.date, existing.whatsapp);
    if (conflict) return err("Tanggal sudah terisi pelanggan lain, booking ini tidak bisa diaktifkan lagi.", 409);
  }
  const sets = [];
  const values = [];
  if ("status" in body) {
    if (!BOOKING_STATUSES.includes(body.status)) return err("Status booking tidak valid.");
    sets.push("status = ?");
    values.push(body.status);
  }
  if ("dp_paid" in body) {
    sets.push("dp_paid = ?");
    values.push(Math.max(0, toInt(body.dp_paid, 0)));
  }
  if ("notes" in body) {
    sets.push("admin_notes = ?");
    values.push(cleanStr(body.notes, 1000));
  }
  if (sets.length === 0) return err("Tidak ada perubahan.");
  await qRun(db, `UPDATE bookings SET ${sets.join(", ")} WHERE id = ?`, ...values, id);
  await audit(db, "booking", `Update booking #${id}${"status" in body ? " status=" + body.status : ""}`);
  return json({ ok: true });
}

async function handleAdminLead(db, body) {
  const id = toInt(body.id, 0);
  if (!id) return err("ID tidak valid.");
  const existing = await qFirst(db, "SELECT id FROM leads WHERE id = ?", id);
  if (!existing) return err("Lead tidak ditemukan.", 404);
  const sets = [];
  const values = [];
  if ("status" in body) {
    const status = cleanStr(body.status, 50);
    if (!status) return err("Status tidak valid.");
    sets.push("status = ?");
    values.push(status);
  }
  if ("follow_up_at" in body) {
    const followUp = cleanStr(body.follow_up_at, 32);
    if (followUp && !isValidDateStr(followUp.slice(0, 10))) return err("Tanggal follow-up tidak valid.");
    sets.push("follow_up_at = ?");
    values.push(followUp);
  }
  if ("notes" in body) {
    sets.push("notes = ?");
    values.push(cleanStr(body.notes, 1000));
  }
  if (sets.length === 0) return err("Tidak ada perubahan.");
  await qRun(db, `UPDATE leads SET ${sets.join(", ")} WHERE id = ?`, ...values, id);
  await audit(db, "lead", `Update lead #${id}`);
  return json({ ok: true });
}

async function handleAdminHold(db, body) {
  const id = toInt(body.id, 0);
  const action = cleanStr(body.action, 32);
  if (!id) return err("ID tidak valid.");
  const hold = await qFirst(db, "SELECT * FROM holds WHERE id = ?", id);
  if (!hold) return err("Hold tidak ditemukan.", 404);

  if (action === "extend") {
    if (hold.status !== "active" || hold.expires_at <= Date.now()) return err("Hold sudah berakhir dan tidak bisa diperpanjang.", 409);
    const expiresAt = Math.max(Date.now(), hold.expires_at) + HOLD_MS;
    await qRun(db, "UPDATE holds SET expires_at = ? WHERE id = ?", expiresAt, id);
    await audit(db, "hold", `Perpanjang hold ${hold.code}`);
    return json({ ok: true, expires_at: expiresAt });
  }
  if (action === "release") {
    if (hold.status !== "active") return err("Hold tidak aktif.", 409);
    await qRun(db, "UPDATE holds SET status = 'released' WHERE id = ?", id);
    await audit(db, "hold", `Lepas hold ${hold.code}`);
    return json({ ok: true });
  }
  if (action === "convert") {
    if (hold.status !== "active" || hold.expires_at <= Date.now()) return err("Hold sudah berakhir, minta klien mengamankan ulang tanggalnya.", 409);
    const conflict = await dateConflict(db, hold.date, hold.whatsapp);
    if (conflict) return err(conflict, 409);
    const pkg = await qFirst(db, "SELECT * FROM packages WHERE name = ? COLLATE NOCASE AND active = 1", hold.package_name);
    if (!pkg) return err("Paket pada hold ini sudah tidak aktif. Perbarui paket dulu di Konten.", 409);
    const settings = await getSettings(db);
    const estimate = pkg ? toInt(pkg.price) : 0;
    const dpDue = Math.round((estimate * settings.dp_percent) / 100);
    const code = await uniqueCode(db, "bookings", "FB-");
    await qRun(
      db,
      `INSERT INTO bookings (code, name, whatsapp, date, package_id, package_name, look, companions, addons, trial, referral_code, notes, estimate, dp_due, dp_paid, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, '', 0, '[]', 0, '', '', ?, ?, 0, 'Baru', ?)`,
      code, hold.name, hold.whatsapp, hold.date, pkg ? pkg.id : null, hold.package_name, estimate, dpDue, nowIso()
    );
    await qRun(db, "UPDATE holds SET status = 'converted' WHERE id = ?", id);
    await audit(db, "hold", `Konversi hold ${hold.code} menjadi booking ${code}`);
    return json({ ok: true, code, estimate, dp_due: dpDue });
  }
  return err("Aksi hold tidak dikenal.");
}

// Baca dimensi dari header gambar; null bila struktur tidak valid.
// File kecil tetap bisa mendeklarasikan piksel raksasa (decompression bomb)
// yang membebani browser client saat dirender.
function imageDimensions(mime, b) {
  try {
    if (mime === "image/png") {
      if (b.length < 24 || String.fromCharCode(...b.subarray(12, 16)) !== "IHDR") return null;
      const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
      return { width: view.getUint32(16), height: view.getUint32(20) };
    }
    if (mime === "image/jpeg") {
      let i = 2;
      while (i + 9 < b.length) {
        if (b[i] !== 0xff) return null;
        const marker = b[i + 1];
        if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
        const len = (b[i + 2] << 8) | b[i + 3];
        if (len < 2 || i + 2 + len > b.length) return null;
        // SOF0/SOF1/SOF2 memuat tinggi & lebar.
        if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2)
          return { height: (b[i + 5] << 8) | b[i + 6], width: (b[i + 7] << 8) | b[i + 8] };
        if (marker === 0xda) return null; // scan data sebelum SOF: tidak valid
        i += 2 + len;
      }
      return null;
    }
    if (mime === "image/webp") {
      const kind = String.fromCharCode(...b.subarray(12, 16));
      if (kind === "VP8X" && b.length >= 30) {
        const w = 1 + (b[24] | (b[25] << 8) | (b[26] << 16));
        const h = 1 + (b[27] | (b[28] << 8) | (b[29] << 16));
        return { width: w, height: h };
      }
      if (kind === "VP8 " && b.length >= 30)
        return { width: (b[26] | (b[27] << 8)) & 0x3fff, height: (b[28] | (b[29] << 8)) & 0x3fff };
      if (kind === "VP8L" && b.length >= 25) {
        const bits = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24);
        return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
      }
      return null;
    }
  } catch (_) {
    return null;
  }
  return null;
}

async function handleAdminUpload(db, body) {
  const dataUrl = String(body.data_url ?? body.dataUrl ?? "");
  const match = dataUrl.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return err("Format gambar tidak didukung. Gunakan JPEG, PNG, atau WebP.");
  const mime = `image/${match[1]}`;
  const b64 = match[2];
  const approxBytes = Math.floor((b64.length * 3) / 4);
  if (approxBytes > MAX_UPLOAD_BYTES) return err("Ukuran gambar maksimal 800KB.", 413);
  let bytes;
  try {
    bytes = base64ToBytes(b64);
  } catch (_) {
    return err("Data gambar tidak valid.");
  }
  if (bytes.length > MAX_UPLOAD_BYTES) return err("Ukuran gambar maksimal 800KB.", 413);
  // Verifikasi magic bytes agar mime tidak bisa dipalsukan.
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
  const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const isWebp =
    bytes.length > 12 &&
    String.fromCharCode(...bytes.subarray(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.subarray(8, 12)) === "WEBP";
  if ((mime === "image/jpeg" && !isJpeg) || (mime === "image/png" && !isPng) || (mime === "image/webp" && !isWebp)) {
    return err("Data gambar tidak valid.");
  }
  const dims = imageDimensions(mime, bytes);
  if (!dims || !dims.width || !dims.height) return err("Data gambar tidak valid.");
  if (dims.width * dims.height > MAX_IMAGE_PIXELS)
    return err("Dimensi gambar terlalu besar. Kompres atau perkecil foto dulu.", 413);
  const imgCount = await qFirst(db, "SELECT COUNT(*) AS c FROM images");
  if (imgCount && imgCount.c >= 300) return err("Penyimpanan foto penuh. Hapus foto lama yang tidak dipakai dulu.", 413);
  const id = randomHex(12);
  await qRun(db, "INSERT INTO images (id, mime, data, created_at) VALUES (?, ?, ?, ?)", id, mime, b64, nowIso());
  await audit(db, "upload", `Gambar ${id} (${mime}, ${bytes.length} byte)`);
  return json({ ok: true, url: `/img/${id}` });
}

async function handleAdminPassword(db, session, body) {
  const current = String(body.current ?? "");
  const next = String(body.next ?? "");
  if (next.length < 10) return err("Kata sandi baru minimal 10 karakter.");
  const auth = await qFirst(db, "SELECT hash, salt, iter FROM admin_auth WHERE id = 1");
  if (!auth) return err("Admin belum dibuat.", 409);
  const computed = await hashPassword(current, base64ToBytes(auth.salt), toInt(auth.iter, 100000));
  if (!timingSafeEqual(computed, auth.hash)) return err("Kata sandi saat ini salah.", 401);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iter = 100000;
  const hash = await hashPassword(next, salt, iter);
  await qRun(db, "UPDATE admin_auth SET hash = ?, salt = ?, iter = ? WHERE id = 1", hash, bytesToBase64(salt), iter);
  // Cabut sesi lain, pertahankan sesi saat ini.
  await qRun(db, "DELETE FROM sessions WHERE token_hash != ?", session.token_hash);
  await audit(db, "password", "Kata sandi admin diganti");
  return json({ ok: true });
}

// ---------------------------------------------------------------------------
// Routing API
// ---------------------------------------------------------------------------

async function handleApi(db, request, url) {
  const path = url.pathname;
  const method = request.method;

  if (method === "GET" && path === "/api/site") return handleSite(db);
  if (method === "GET" && path === "/api/status") {
    const limited = await rateLimit(db, request, "status", 30, 60 * 60 * 1000);
    if (limited) return limited;
    return handleStatus(db, url.searchParams.get("code"), url.searchParams.get("whatsapp"));
  }
  if (method === "GET" && path === "/api/admin/me") return handleMe(db, request);

  if (method === "POST") {
    const { body, error } = await parseJsonBody(request);
    if (error) return error;

    if (path === "/api/booking" || path === "/api/hold" || path === "/api/lead") {
      const limited = await rateLimit(db, request, path, 20, 60 * 60 * 1000);
      if (limited) return limited;
    }
    if (path === "/api/status") {
      // POST agar kode + nomor WA tidak masuk URL/log/history browser.
      const limited = await rateLimit(db, request, "status", 30, 60 * 60 * 1000);
      if (limited) return limited;
      return handleStatus(db, body.code, body.whatsapp);
    }
    if (path === "/api/booking") return handleBooking(db, body);
    if (path === "/api/hold") return handleHold(db, body);
    if (path === "/api/lead") return handleLead(db, body);
    if (path === "/api/admin/setup") return handleSetup(db, body);
    if (path === "/api/admin/login") return handleLogin(db, request, body);

    if (path.startsWith("/api/admin/")) {
      const session = await getSession(db, request);
      if (!session) return err("Silakan masuk sebagai admin.", 401);
      const csrf = request.headers.get("x-csrf") || "";
      if (!timingSafeEqual(csrf, session.csrf)) return err("Token CSRF tidak valid.", 403);

      if (path === "/api/admin/logout") {
        await qRun(db, "DELETE FROM sessions WHERE token_hash = ?", session.token_hash);
        await audit(db, "logout", "Logout admin");
        return json({ ok: true }, 200, {
          "Set-Cookie": `${SESSION_COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`,
        });
      }
      if (path === "/api/admin/save") return handleAdminSave(db, body);
      if (path === "/api/admin/delete") return handleAdminDelete(db, body);
      if (path === "/api/admin/booking") return handleAdminBooking(db, body);
      if (path === "/api/admin/lead") return handleAdminLead(db, body);
      if (path === "/api/admin/hold") return handleAdminHold(db, body);
      if (path === "/api/admin/upload") {
        const limited = await rateLimit(db, request, "admin-upload", 60, 60 * 60 * 1000);
        if (limited) return limited;
        return handleAdminUpload(db, body);
      }
      if (path === "/api/admin/password") {
        // Sesi tercuri tidak boleh menebak kata sandi saat ini tanpa batas
        // untuk mengunci owner keluar.
        const limited = await rateLimit(db, request, "admin-password", 10, 60 * 60 * 1000);
        if (limited) return limited;
        return handleAdminPassword(db, session, body);
      }
      return err("Endpoint tidak ditemukan.", 404);
    }
  }

  if (method === "GET" && path === "/api/admin/data") {
    const session = await getSession(db, request);
    if (!session) return err("Silakan masuk sebagai admin.", 401);
    return handleAdminData(db);
  }

  if (path.startsWith("/api/")) {
    const known = [
      "/api/site", "/api/status", "/api/booking", "/api/hold", "/api/lead",
      "/api/admin/me", "/api/admin/data", "/api/admin/setup", "/api/admin/login",
      "/api/admin/logout", "/api/admin/save", "/api/admin/delete", "/api/admin/booking",
      "/api/admin/lead", "/api/admin/hold", "/api/admin/upload", "/api/admin/password",
    ];
    if (known.includes(path)) return err("Metode tidak diizinkan.", 405);
    return err("Endpoint tidak ditemukan.", 404);
  }
  return err("Halaman tidak ditemukan.", 404);
}

// ---------------------------------------------------------------------------
// Aset statis & misc
// ---------------------------------------------------------------------------

const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#2b1d16"/><circle cx="32" cy="32" r="24" fill="none" stroke="#c9a24b" stroke-width="1.5"/><text x="32" y="41" font-family="Georgia, 'Times New Roman', serif" font-size="24" fill="#e8d5a8" text-anchor="middle" letter-spacing="1">FB</text></svg>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    try {
      if (!env || !env.DB) return err("Layanan belum terkonfigurasi.", 500);

      if ((request.method === "GET" || request.method === "HEAD") && path === "/") {
        return textResponse(ASSETS.html, "text/html; charset=utf-8", 200, { "Cache-Control": "no-cache" });
      }
      if ((request.method === "GET" || request.method === "HEAD") && (path === "/admin" || path === "/admin/")) {
        // Panel admin dibuka dari server (bukan menunggu timing JS): curtain
        // disembunyikan, panel tidak hidden, placeholder sesi langsung tampil.
        // app.js kemudian mengganti placeholder dengan form setup/login.
        const adminHtml = ASSETS.html
          .replace(/<title>[^<]*<\/title>/, "<title>Panel Admin — FARIDA BRIDAL</title>")
          .replace("<body>", '<body class="admin-route">')
          .replace('<section class="admin hidden" id="adminPanel"',
            '<section class="admin" id="adminPanel"')
          .replace('<div id="adminAuth"></div>',
            '<div id="adminAuth"><div class="admin-auth"><div class="seal seal-lg"><span>FB</span></div>' +
            '<p class="script" style="font-size:2.6rem">Farida</p><h3>Panel Admin</h3>' +
            '<p class="muted">Memeriksa sesi…</p></div></div>');
        return textResponse(adminHtml, "text/html; charset=utf-8", 200, { "Cache-Control": "no-store" });
      }
      if ((request.method === "GET" || request.method === "HEAD") && path === "/styles.css") {
        return textResponse(ASSETS.css, "text/css; charset=utf-8", 200, { "Cache-Control": "public, max-age=3600" });
      }
      if ((request.method === "GET" || request.method === "HEAD") && path === "/app.js") {
        return textResponse(ASSETS.js, "text/javascript; charset=utf-8", 200, { "Cache-Control": "public, max-age=3600" });
      }
      if ((request.method === "GET" || request.method === "HEAD") && path === "/robots.txt") {
        return textResponse(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${url.origin}/sitemap.xml\n`, "text/plain; charset=utf-8");
      }
      if ((request.method === "GET" || request.method === "HEAD") && path === "/sitemap.xml") {
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${url.origin}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url></urlset>\n`;
        return textResponse(xml, "application/xml; charset=utf-8");
      }
      if ((request.method === "GET" || request.method === "HEAD") && path === "/favicon.svg") {
        return textResponse(FAVICON_SVG, "image/svg+xml", 200, { "Cache-Control": "public, max-age=86400" });
      }

      await ensureSchema(env.DB);

      if ((request.method === "GET" || request.method === "HEAD") && path.startsWith("/img/")) {
        const id = path.slice(5);
        if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) return err("Gambar tidak ditemukan.", 404);
        const img = await qFirst(env.DB, "SELECT mime, data FROM images WHERE id = ?", id);
        if (!img) return err("Gambar tidak ditemukan.", 404);
        return new Response(base64ToBytes(img.data), {
          status: 200,
          headers: securityHeaders({
            "Content-Type": img.mime,
            "Cache-Control": "public, max-age=31536000, immutable",
          }),
        });
      }

      if (path.startsWith("/api/")) return await handleApi(env.DB, request, url);

      return textResponse("Halaman tidak ditemukan — Farida Bridal", "text/plain; charset=utf-8", 404);
    } catch (e) {
      console.error("Worker error:", e);
      return err("Terjadi kesalahan pada server. Silakan coba lagi.", 500);
    }
  },
};

const ASSETS = { html: "__HTML__", css: "__CSS__", js: "__JS__" };
