// Cursos de guitarra e de piano (api.joaocostart.com/api/course/... e /api/auth/...).
// Contas com email e password, progresso de cada pessoa (teoria lida, perguntas, vídeo da parte prática)
// e revisão dos vídeos no admin. O conteúdo está em curso.json (guitarra) e curso-piano.json
// (as respostas certas nunca saem daqui). Os ids das aulas são únicos entre os dois cursos.
import GUITAR from "./curso.json";
import PIANO from "./curso-piano.json";

const COURSES = [GUITAR, PIANO];
const COURSE_BY = Object.fromEntries(COURSES.map((c) => [c.id, c]));
const LESSON_AT = {}; // id da aula -> [curso, posição]
for (const c of COURSES) c.lessons.forEach((l, i) => { LESSON_AT[l.id] = [c, i]; });
const VIDEO_MAX = 25 * 1024 * 1024; // limite de um valor no KV da Cloudflare
const VIDEO_EXT = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov", "video/x-m4v": "m4v", "video/3gpp": "3gp", "video/x-matroska": "mkv" };
const AVATAR_TYPE = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
const PBKDF2_ITER = 20000; // fica guardado com cada password (pode subir-se mais tarde sem estragar as antigas)
const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const rid = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));

let ready = false;
export async function courseTables(env) {
  if (ready) return;
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS accounts (email TEXT PRIMARY KEY, uid TEXT NOT NULL UNIQUE, data TEXT NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS progress (uid TEXT NOT NULL, lesson TEXT NOT NULL, t TEXT, data TEXT NOT NULL, PRIMARY KEY (uid, lesson))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS pending (h TEXT PRIMARY KEY, email TEXT NOT NULL, created INTEGER NOT NULL, code TEXT NOT NULL, exp INTEGER NOT NULL, sent INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS mails (t INTEGER NOT NULL, email TEXT, ip TEXT)"),
  ]);
  ready = true;
}

// ---------- confirmação do email ----------
// Só fica ligada quando o segredo RESEND_KEY existe (npx wrangler secret put RESEND_KEY); sem ele, as contas abrem logo.
// Enquanto não confirma, a pessoa está em "pending" (não há conta nem sessão). Quem confirma precisa do código do email E do bilhete dado ao browser.
const mailOn = (env) => !!env.RESEND_KEY;
const DAY = 864e5, CODE_MIN = 30, MAX_TRIES = 5;
const newCode = () => { let n; do n = crypto.getRandomValues(new Uint32Array(1))[0]; while (n >= 4294000000); return String(n % 1000000).padStart(6, "0"); };
const escH = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
async function sendCode(env, email, name, code, ip) { // devolve uma mensagem de erro, ou null
  const now = Date.now();
  await env.DB.prepare("DELETE FROM mails WHERE t<?").bind(now - DAY).run();
  const n = await env.DB.prepare("SELECT COUNT(*) a, COALESCE(SUM(email=?),0) e, COALESCE(SUM(ip=?),0) i FROM mails").bind(email, ip).first();
  if (n.e >= 6 || n.i >= 15) return ["Já enviei muitos códigos hoje. Tenta amanhã.", 429];
  if (n.a >= 95) return ["Hoje já não consigo enviar mais emails. Tenta amanhã.", 429]; // o plano grátis do Resend tem 100 por dia
  await env.DB.prepare("INSERT INTO mails(t,email,ip) VALUES(?,?,?)").bind(now, email, ip).run();
  const txt = `Olá ${name},\n\nO teu código para confirmar o email é: ${code}\n\nEscreve-o na página do curso. É válido durante ${CODE_MIN} minutos.\n\nSe não foste tu, ignora este email: sem o código, nada acontece.\n\nJoão Costa\n${env.SITE}`;
  const html = `<div style="background:#33241a;padding:32px 16px;font-family:Georgia,serif;color:#33241b"><div style="max-width:460px;margin:auto;background:#efe5d0;border:1px solid #bda581;padding:30px"><p style="margin:0 0 14px;font-size:17px">Olá ${escH(name)},</p><p style="margin:0 0 18px;font-size:17px">O teu código para confirmar o email é:</p><p style="margin:0 0 18px;font-size:36px;letter-spacing:8px;font-weight:bold;color:#7d4a2b">${code}</p><p style="margin:0 0 14px;font-size:16px">Escreve-o na página do curso. É válido durante ${CODE_MIN} minutos.</p><p style="margin:0;font-size:14px;color:#604b3b">Se não foste tu, ignora este email: sem o código, nada acontece.</p></div></div>`;
  try {
    const r = await fetch(env.MAIL_URL || "https://api.resend.com/emails", { method: "POST", headers: { Authorization: "Bearer " + env.RESEND_KEY, "Content-Type": "application/json", "User-Agent": "site-api" },
      body: JSON.stringify({ from: env.MAIL_FROM, to: [email], subject: `${code} é o teu código de confirmação`, text: txt, html }) });
    if (r.ok) return null;
    console.log("email falhou", r.status, (await r.text()).slice(0, 300));
  } catch (e) { console.log("email falhou", String(e)); }
  return ["Não consegui enviar o email. Confirma o endereço e tenta outra vez.", 502];
}

async function derive(pw, salt, iter) {
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: iter }, key, 256));
}
async function newPw(pw) { const salt = rid(16); return { salt, iter: PBKDF2_ITER, hash: await derive(pw, salt, PBKDF2_ITER) }; }
async function pwOk(rec, pw) {
  const h = await derive(pw, rec.salt, rec.iter || PBKDF2_ITER);
  return h.length === rec.hash.length && crypto.subtle.timingSafeEqual(enc.encode(h), enc.encode(rec.hash));
}
const cleanEmail = (v) => String(v || "").trim().toLowerCase().slice(0, 120);
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// ---------- treinos por níveis, estrelas e pontos ----------
// Cada treino (practice.live) tem lv 1 (base, sem o campo), 2 (intermédio) ou 3 (avançado). Conta como passado com 80%.
// p.train = { índice: [melhor %, melhor bpm] }; p.hard = perguntas de desafio. A linha "_meta" guarda os dias de prática e o treino do dia.
const PASS = 80, TRAIN_XP = { 1: 5, 2: 10, 3: 20 }, DAILY_XP = 15, META = "_meta";
const liveOf = (L) => (L.practice && L.practice.live) || [];
const lvOf = (x) => x.lv || 1;
const trainOk = (p, i) => !!(p.train && p.train[i] && p.train[i][0] >= PASS);
const levelDone = (L, p, lv) => { const q = liveOf(L).map((x, i) => [x, i]).filter(([x]) => lvOf(x) === lv); return q.length > 0 && q.every(([, i]) => trainOk(p, i)); };
// 1 estrela: vídeo enviado; +1: todos os treinos intermédios; +1: todos os avançados e o desafio completo
const starsOf = (L, p) => (p.video ? 1 : 0) + (levelDone(L, p, 2) ? 1 : 0) + (levelDone(L, p, 3) && p.hard && p.hard.passed ? 1 : 0);
const today = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Lisbon" }).format(new Date());
const dayBefore = (d) => new Date(Date.parse(d + "T12:00:00Z") - 864e5).toISOString().slice(0, 10);
function streakOf(days) { // dias seguidos até hoje (ou até ontem, se hoje ainda não praticou)
  const set = new Set(days), t = today();
  let d = set.has(t) ? t : dayBefore(t), n = 0;
  while (set.has(d)) { n++; d = dayBefore(d); }
  return n;
}
function statsOf(C, prog) {
  const meta = prog[META] || {}, o = { xp: 0, max: 0, stars: 0, starsMax: 3 * C.lessons.length, trained: [0, 0, 0], trains: [0, 0, 0], hard: 0, hardMax: 0 };
  for (const L of C.lessons) {
    const p = prog[L.id] || {}, hn = (L.hard || []).length;
    o.stars += starsOf(L, p);
    o.xp += (p.theory ? 10 : 0) + (p.quiz && p.quiz.passed ? 20 : 0) + (p.video ? 30 : 0);
    o.max += 60 + hn * 10;
    o.hardMax += hn;
    const h = p.hard ? Math.min(p.hard.score, hn) : 0;
    o.hard += h; o.xp += h * 10;
    liveOf(L).forEach((x, i) => { const v = lvOf(x); o.trains[v - 1]++; o.max += TRAIN_XP[v]; if (trainOk(p, i)) { o.trained[v - 1]++; o.xp += TRAIN_XP[v]; } });
  }
  o.dailies = ((meta.daily || {})[C.id] || {}).n || 0;
  o.xp += o.dailies * DAILY_XP;
  o.streak = streakOf(meta.days || []); o.best = Math.max(meta.best || 0, o.streak); o.days = (meta.days || []).length;
  o.today = (meta.days || []).includes(today());
  return o;
}
// regista que hoje houve prática (guarda no máximo 400 dias)
async function markDay(env, uid, prog, now) {
  const meta = prog[META] || (prog[META] = {}), t = today();
  if ((meta.days || []).includes(t)) return;
  meta.days = [...(meta.days || []), t].slice(-400);
  meta.best = Math.max(meta.best || 0, streakOf(meta.days));
  await saveProg(env, uid, META, meta, now);
}
// treino do dia: 4 treinos das aulas já abertas (o mais fraco, um para rever, um mais difícil e um de ouvido, se houver)
function pickDaily(C, prog, seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const rnd = () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; };
  const all = [];
  C.lessons.forEach((L) => { const p = prog[L.id] || {}; if (p.quiz && p.quiz.passed) liveOf(L).forEach((x, i) => all.push({ id: L.id, i, x, v: lvOf(x), pct: p.train && p.train[i] ? p.train[i][0] : null })); });
  const out = [], take = (f) => { const q = all.filter((a) => !out.includes(a) && f(a)); if (q.length) out.push(q[Math.floor(rnd() * q.length)]); };
  take((a) => a.pct != null && a.pct < 95 && a.x.k !== "ouvido");
  take((a) => a.pct != null && a.pct >= PASS && a.x.k !== "ouvido");
  take((a) => a.v > 1 && (a.pct == null || a.pct < PASS) && a.x.k !== "ouvido");
  take((a) => a.x.k === "ouvido");
  while (out.length < Math.min(4, all.length)) take(() => true);
  return out.map((a) => [a.id, a.i]);
}

// o que o browser recebe do progresso (sem o nome do ficheiro no KV)
function pubProg(p, L) {
  if (!p) return {};
  const o = {};
  if (L) { o.stars = starsOf(L, p); if (p.train) o.train = p.train; if (p.hard) o.hard = { score: p.hard.score, total: p.hard.total, passed: !!p.hard.passed }; }
  if (p.theory) o.theory = p.theory;
  if (p.quiz) o.quiz = { score: p.quiz.score, total: p.quiz.total, passed: !!p.quiz.passed, tries: p.quiz.tries || 0 };
  if (p.video) o.video = { t: p.video.t, size: p.video.size, type: p.video.type, status: p.video.status, note: p.video.note || "", ex: p.video.ex || "", reviewed: p.video.reviewed || "" };
  return o;
}
// uma aula está aberta se todas as anteriores (do mesmo curso) já têm vídeo enviado;
// quem já tinha avançado não fica bloqueado por aulas novas inseridas antes (abre até à seguinte à última com vídeo)
function openUpTo(C, prog) {
  const ls = C.lessons;
  let i = 0;
  while (i < ls.length - 1 && prog[ls[i].id] && prog[ls[i].id].video) i++;
  for (let k = ls.length - 1; k > i; k--) if (prog[ls[k].id] && prog[ls[k].id].video) { i = Math.min(k + 1, ls.length - 1); break; }
  return i;
}
const outline = (C) => C.lessons.map(({ id, title, short, img, minutes }) => ({ id, title, short, img, minutes }));
// percentagem do curso: cada aula tem 3 passos (teoria lida, perguntas certas, vídeo enviado)
function pctOf(C, prog) {
  let done = 0;
  for (const l of C.lessons) { const p = prog[l.id] || {}; done += (p.theory ? 1 : 0) + (p.quiz && p.quiz.passed ? 1 : 0) + (p.video ? 1 : 0); }
  return Math.round((done / (3 * C.lessons.length)) * 100);
}
function summaryOf(C, prog) { // resumo do progresso de uma pessoa num curso
  const ls = C.lessons, open = openUpTo(C, prog);
  const sent = ls.filter((l) => prog[l.id] && prog[l.id].video).length;
  const approved = ls.filter((l) => prog[l.id] && prog[l.id].video && prog[l.id].video.status === "approved").length;
  const started = ls.some((l) => prog[l.id]);
  return { id: C.id, title: C.title, total: ls.length, sent, approved, open, started, pct: pctOf(C, prog), stars: ls.reduce((a, l) => a + starsOf(l, prog[l.id] || {}), 0), next: (ls.find((l, i) => i <= open && !(prog[l.id] && prog[l.id].video)) || ls[Math.min(open, ls.length - 1)]).id };
}
const publicLesson = (l) => ({ ...l, quiz: l.quiz.map(({ q, o, fig }) => (fig ? { q, o, fig } : { q, o })), hard: (l.hard || []).map(({ q, o }) => ({ q, o })) });

async function progressOf(env, uid) {
  const rows = (await env.DB.prepare("SELECT lesson, data FROM progress WHERE uid=?").bind(uid).all()).results;
  return Object.fromEntries(rows.map((r) => [r.lesson, JSON.parse(r.data)]));
}
const saveProg = (env, uid, lesson, data, now) =>
  env.DB.prepare("INSERT INTO progress(uid,lesson,t,data) VALUES(?,?,?,?) ON CONFLICT(uid,lesson) DO UPDATE SET t=excluded.t, data=excluded.data")
    .bind(uid, lesson, now, JSON.stringify(data)).run();

// apagar uma pessoa: conta, progresso e vídeos
export async function deleteCourseUser(env, uid) {
  await courseTables(env);
  const prog = await progressOf(env, uid);
  for (const p of Object.values(prog)) if (p.video && p.video.key) await env.MEDIA.delete(p.video.key);
  const u = await env.DB.prepare("SELECT json_extract(data,'$.picture') pic FROM users WHERE uid=?").bind(uid).first();
  const av = u && String(u.pic || "").match(/\/api\/avatar\/([\w.-]+)$/);
  if (av) await env.MEDIA.delete("avatar/" + av[1]);
  await env.DB.batch([env.DB.prepare("DELETE FROM pending WHERE email IN (SELECT email FROM accounts WHERE uid=?)").bind(uid), env.DB.prepare("DELETE FROM mails WHERE email IN (SELECT email FROM accounts WHERE uid=?)").bind(uid), env.DB.prepare("DELETE FROM accounts WHERE uid=?").bind(uid), env.DB.prepare("DELETE FROM progress WHERE uid=?").bind(uid)]);
}
export async function hasAccount(env, uid) {
  await courseTables(env);
  return !!(await env.DB.prepare("SELECT 1 FROM accounts WHERE uid=?").bind(uid).first());
}

// h = utilidades do index.js: { json, text, empty, body, nowISO, ago, sha256, tokenUrlsafe, userFromToken, ipOf, geoOf, kvGet, kvSet, push, isAdmin }
export async function courseRoute(req, env, ctx, url, h) {
  const p = url.pathname, m = req.method, DB = env.DB;
  const { json, text, empty, body, nowISO, ago } = h;
  let mm0;
  if (!p.startsWith("/api/course") && !p.startsWith("/api/auth/") && !p.startsWith("/api/profile") && !p.startsWith("/api/avatar/")) return null;
  await courseTables(env);

  const bearer = () => { const a = req.headers.get("Authorization") || ""; return a.startsWith("Bearer ") ? a.slice(7) : ""; };
  async function student() { // pessoa com conta do curso (email + password)
    const [uid, u] = await h.userFromToken(env, bearer());
    if (!u) return [null, null, null];
    const acc = await DB.prepare("SELECT email FROM accounts WHERE uid=?").bind(uid).first();
    return acc ? [uid, u, acc.email] : [null, null, null];
  }
  async function session(uid, u, email) {
    const token = h.tokenUrlsafe(24);
    await DB.prepare("INSERT INTO tokens(h,uid) VALUES(?,?)").bind(await h.sha256(token), uid).run();
    return json({ uid, token, name: u.name, ig: u.ig || "", picture: u.picture || "", email, course: true });
  }

  // cria a conta (logo, ou depois de o email ser confirmado). Devolve {uid,u} ou {err,code}
  async function createAccount({ uid, name, email, pw }) {
    if (await DB.prepare("SELECT 1 FROM accounts WHERE email=?").bind(email).first()) return { err: "Já existe uma conta com este email. Entra com a tua password.", code: 409 };
    const now = nowISO(), ip = h.ipOf(req);
    // quem já se registou para comentar (só com o nome) fica com a mesma conta
    const r = uid && await DB.prepare("SELECT data FROM users WHERE uid=? AND uid NOT IN (SELECT uid FROM accounts)").bind(uid).first();
    let u;
    if (r) {
      u = { ...JSON.parse(r.data), name, email, provider: "email" };
      await DB.prepare("UPDATE users SET data=? WHERE uid=?").bind(JSON.stringify(u), uid).run();
    } else {
      uid = rid(4);
      u = { name, ig: "", email, created: now, provider: "email", ip, geo: h.geoOf(req) };
      await DB.prepare("INSERT INTO users(uid,created,ip,data) VALUES(?,?,?,?)").bind(uid, now, ip, JSON.stringify(u)).run();
    }
    await DB.prepare("INSERT INTO accounts(email,uid,data) VALUES(?,?,?)").bind(email, uid, JSON.stringify({ ...pw, created: now })).run();
    ctx.waitUntil((async () => {
      if ((await h.notifyCfg(env)).comments) await h.push(env, `Novo aluno no curso: ${name}`, email, ["guitar"], `${env.SITE}/admin#curso`);
    })());
    return { uid, u };
  }
  // guarda o pedido, envia o código e devolve {confirm: email, ticket}
  async function askCode(email, data) {
    const now = Date.now(), code = newCode(), ticket = h.tokenUrlsafe(24), th = await h.sha256(ticket);
    await DB.prepare("DELETE FROM pending WHERE created<?").bind(now - 2 * DAY).run();
    const bad = await sendCode(env, email, data.name, code, h.ipOf(req));
    if (bad) return text(...bad);
    await DB.prepare("INSERT INTO pending(h,email,created,code,exp,sent,data) VALUES(?,?,?,?,?,?,?)")
      .bind(th, email, now, await h.sha256(ticket + code), now + CODE_MIN * 6e4, now, JSON.stringify(data)).run();
    return json({ confirm: email, ticket });
  }

  // ---------- contas ----------
  if (p === "/api/auth/confirm" && m === "POST") {
    const d = await body(req), ticket = String(d.ticket || ""), th = await h.sha256(ticket), now = Date.now();
    // conta a tentativa antes de comparar: pedidos ao mesmo tempo não ganham tentativas
    const r = await DB.prepare("UPDATE pending SET tries=tries+1 WHERE h=? RETURNING *").bind(th).first();
    if (!r || r.created < now - 2 * DAY) return text("Este pedido já não é válido. Começa outra vez.", 410);
    if (r.exp < now) return text("O código expirou. Pede um novo.", 400);
    if (r.tries > MAX_TRIES) return text("Demasiadas tentativas. Pede um código novo.", 429);
    if ((await h.sha256(ticket + String(d.code || "").replace(/\D/g, ""))) !== r.code) return text("O código não está certo. Confirma no email.", 400);
    const used = await DB.prepare("DELETE FROM pending WHERE h=? RETURNING h").bind(th).first(); // cada código só serve uma vez
    if (!used) return text("Este pedido já não é válido. Começa outra vez.", 410);
    const q = JSON.parse(r.data);
    if (q.change) { // mudança de email de uma conta que já existe
      if (await DB.prepare("SELECT 1 FROM accounts WHERE email=?").bind(r.email).first()) return text("Já existe uma conta com esse email.", 409);
      const [uid] = await student();
      if (uid !== q.change) return text("Entra outra vez.", 401);
      await DB.batch([DB.prepare("UPDATE accounts SET email=? WHERE uid=?").bind(r.email, uid), DB.prepare("UPDATE users SET data=json_set(data,'$.email',?) WHERE uid=?").bind(r.email, uid)]);
      return json({ email: r.email });
    }
    const a = await createAccount({ uid: q.uid, name: q.name, email: r.email, pw: q.pw });
    if (a.err) return text(a.err, a.code);
    await DB.prepare("DELETE FROM pending WHERE email=?").bind(r.email).run();
    return session(a.uid, a.u, r.email);
  }
  if (p === "/api/auth/resend" && m === "POST") {
    const d = await body(req), ticket = String(d.ticket || ""), th = await h.sha256(ticket), now = Date.now();
    const r = await DB.prepare("SELECT * FROM pending WHERE h=?").bind(th).first();
    if (!r || r.created < now - 2 * DAY) return text("Este pedido já não é válido. Começa outra vez.", 410);
    if (now - r.sent < 45e3) return text("Acabei de enviar um código. Espera um minuto e vê também o spam.", 429);
    const code = newCode(), bad = await sendCode(env, r.email, JSON.parse(r.data).name, code, h.ipOf(req));
    if (bad) return text(...bad);
    await DB.prepare("UPDATE pending SET code=?, exp=?, sent=?, tries=0 WHERE h=?").bind(await h.sha256(ticket + code), now + CODE_MIN * 6e4, now, th).run();
    return empty();
  }
  if (p === "/api/auth/signup" && m === "POST") {
    const d = await body(req);
    if (d.website) return empty();
    const name = String(d.name || "").replace(/\s+/g, " ").trim().slice(0, 60);
    const email = cleanEmail(d.email), pw = String(d.password || "");
    if (!name) return text("Escreve o teu nome", 400);
    if (!EMAIL.test(email)) return text("Email inválido", 400);
    if (pw.length < 8) return text("A password tem de ter pelo menos 8 caracteres", 400);
    if (pw.length > 200) return text("Password demasiado comprida", 400);
    if (!d.accept) return text("Tens de aceitar a nota de privacidade", 400);
    if (await DB.prepare("SELECT 1 FROM accounts WHERE email=?").bind(email).first())
      return text("Já existe uma conta com este email. Entra com a tua password.", 409);
    const [uid] = await h.userFromToken(env, d.token);
    if (!uid && (await DB.prepare("SELECT COUNT(*) n FROM users WHERE ip=? AND created>?").bind(h.ipOf(req), ago(86400)).first()).n >= 5)
      return text("Demasiados registos a partir desta rede. Tenta amanhã.", 429);
    const nu = { uid: uid || "", name, pw: await newPw(pw) };
    if (mailOn(env)) return askCode(email, nu);
    const a = await createAccount({ ...nu, email });
    return a.err ? text(a.err, a.code) : session(a.uid, a.u, email);
  }
  if (p === "/api/auth/login" && m === "POST") {
    const d = await body(req);
    const ip = h.ipOf(req), now = nowISO(), fk = "login_fail:" + ip;
    const fails = (await h.kvGet(env, fk, [])).filter((t) => t > ago(15 * 60));
    if (fails.length >= 10) return text("Demasiadas tentativas. Espera 15 minutos.", 429);
    const email = cleanEmail(d.email);
    const acc = await DB.prepare("SELECT uid, data FROM accounts WHERE email=?").bind(email).first();
    if (!acc && mailOn(env)) { // registou-se mas ainda não confirmou o email: envia outro código
      for (const r of (await DB.prepare("SELECT data FROM pending WHERE email=? AND created>? ORDER BY created DESC LIMIT 3").bind(email, Date.now() - 2 * DAY).all()).results) {
        const q = JSON.parse(r.data);
        if (q.pw && await pwOk(q.pw, String(d.password || ""))) return askCode(email, q);
      }
    }
    if (!acc || !(await pwOk(JSON.parse(acc.data), String(d.password || "")))) {
      await h.kvSet(env, fk, fails.concat([now]));
      return text("Email ou password errados.", 401);
    }
    const r = await DB.prepare("SELECT data FROM users WHERE uid=?").bind(acc.uid).first();
    if (!r) return text("Email ou password errados.", 401);
    return session(acc.uid, JSON.parse(r.data), email);
  }
  if (p === "/api/auth/password" && m === "POST") {
    const [uid, , email] = await student();
    if (!uid) return text("Entra outra vez.", 401);
    const d = await body(req), pw = String(d.password || "");
    const acc = await DB.prepare("SELECT data FROM accounts WHERE uid=?").bind(uid).first();
    if (!(await pwOk(JSON.parse(acc.data), String(d.old || "")))) return text("A password atual está errada.", 403);
    if (pw.length < 8 || pw.length > 200) return text("A password nova tem de ter pelo menos 8 caracteres", 400);
    await DB.prepare("UPDATE accounts SET data=? WHERE email=?").bind(JSON.stringify({ ...JSON.parse(acc.data), ...(await newPw(pw)) }), email).run();
    return empty();
  }

  // ---------- perfil (qualquer pessoa registada: só com nome, ou com email e password) ----------
  if ((mm0 = p.match(/^\/api\/avatar\/([\w]{4,40}-[0-9a-f]{12}\.(jpg|webp|png))$/)) && m === "GET") {
    const o = await env.MEDIA.get("avatar/" + mm0[1], "stream");
    return o ? new Response(o, { headers: { "Content-Type": AVATAR_TYPE[mm0[2]], "Cache-Control": "public, max-age=31536000, immutable" } }) : text("Não encontrado", 404);
  }
  if (p.startsWith("/api/profile")) {
    const [uid, u] = await h.userFromToken(env, bearer());
    if (!uid) return text("Entra outra vez.", 401);
    const accRow = await DB.prepare("SELECT email, data FROM accounts WHERE uid=?").bind(uid).first();
    const saveUser = (nu) => DB.prepare("UPDATE users SET data=? WHERE uid=?").bind(JSON.stringify(nu), uid).run();
    const needPw = async (pw) => !accRow || await pwOk(JSON.parse(accRow.data), String(pw || ""));
    if (p === "/api/profile" && m === "GET") {
      const cs = (await DB.prepare("SELECT data FROM comments WHERE uid=? ORDER BY t DESC LIMIT 50").bind(uid).all()).results.map((r) => JSON.parse(r.data));
      const comments = [];
      for (const c of cs) comments.push({ id: c.id, page: c.page, title: (await h.pageTitle(env, c.page)) || "", text: c.text, t: c.t, reply: c.reply || "" });
      const prog = accRow ? await progressOf(env, uid) : {};
      const courses = accRow ? COURSES.map((C) => summaryOf(C, prog)) : [];
      const sessions = (await DB.prepare("SELECT COUNT(*) n FROM tokens WHERE uid=?").bind(uid).first()).n;
      return json({ uid, name: u.name, ig: u.ig || "", picture: u.picture || "", email: accRow ? accRow.email : "", created: u.created || "",
        course: !!accRow, comments, sessions, courses,
        progress: accRow ? courses[0] : null, next: accRow ? courses[0].next : null }); // progress/next: compatibilidade (guitarra)
    }
    if (p === "/api/profile" && m === "POST") { // nome e @instagram
      const d = await body(req);
      const name = String(d.name || "").replace(/\s+/g, " ").trim().slice(0, 60);
      const ig = h.cleanIg(d.ig);
      if (!name) return text("Escreve o teu nome", 400);
      if (ig === null) return text("O @instagram só pode ter letras, números, pontos e _", 400);
      await saveUser({ ...u, name, ig });
      // os comentários guardam uma cópia do nome: atualiza-os também
      await DB.prepare("UPDATE comments SET data=json_set(data,'$.name',?,'$.ig',?) WHERE uid=?").bind(name, ig, uid).run();
      return json({ name, ig });
    }
    if (p === "/api/profile/email" && m === "POST") {
      if (!accRow) return text("Esta conta ainda não tem password.", 400);
      const d = await body(req), email = cleanEmail(d.email);
      if (!EMAIL.test(email)) return text("Email inválido", 400);
      if (!(await needPw(d.password))) return text("A password está errada.", 403);
      if (email !== accRow.email) {
        if (await DB.prepare("SELECT 1 FROM accounts WHERE email=?").bind(email).first()) return text("Já existe uma conta com esse email.", 409);
        if (mailOn(env)) return askCode(email, { change: uid, name: u.name });
        await DB.batch([DB.prepare("UPDATE accounts SET email=? WHERE uid=?").bind(email, uid),
          DB.prepare("UPDATE users SET data=json_set(data,'$.email',?) WHERE uid=?").bind(email, uid)]);
      }
      return json({ email });
    }
    if (p === "/api/profile/password" && m === "POST") { // criar (contas só com nome) ou mudar a password
      const d = await body(req), pw = String(d.password || "");
      if (pw.length < 8 || pw.length > 200) return text("A password nova tem de ter pelo menos 8 caracteres", 400);
      if (accRow) {
        if (!(await needPw(d.old))) return text("A password atual está errada.", 403);
        await DB.prepare("UPDATE accounts SET data=? WHERE uid=?").bind(JSON.stringify({ ...JSON.parse(accRow.data), ...(await newPw(pw)) }), uid).run();
        return json({ email: accRow.email });
      }
      const email = cleanEmail(d.email);
      if (!EMAIL.test(email)) return text("Escreve o teu email", 400);
      if (await DB.prepare("SELECT 1 FROM accounts WHERE email=?").bind(email).first()) return text("Já existe uma conta com esse email.", 409);
      if (mailOn(env)) return askCode(email, { uid, name: u.name, pw: await newPw(pw) });
      await DB.prepare("INSERT INTO accounts(email,uid,data) VALUES(?,?,?)").bind(email, uid, JSON.stringify({ ...(await newPw(pw)), created: nowISO() })).run();
      await saveUser({ ...u, email, provider: "email" });
      return json({ email, course: true });
    }
    if (p === "/api/profile/photo" && (m === "PUT" || m === "DELETE")) {
      const old = (u.picture || "").match(/\/api\/avatar\/([\w.-]+)$/);
      if (m === "PUT") {
        const type = (req.headers.get("Content-Type") || "").split(";")[0].trim();
        const ext = Object.keys(AVATAR_TYPE).find((k) => AVATAR_TYPE[k] === type);
        if (!ext) return text("Usa uma imagem jpg, png ou webp.", 415);
        const buf = await req.arrayBuffer();
        if (buf.byteLength > 1024 * 1024) return text("A imagem tem mais de 1 MB.", 413);
        if (buf.byteLength < 100) return text("Imagem vazia.", 400);
        const name = `${uid}-${rid(6)}.${ext}`;
        await env.MEDIA.put("avatar/" + name, buf);
        u.picture = `${url.origin}/api/avatar/${name}`;
      } else delete u.picture;
      if (old) await env.MEDIA.delete("avatar/" + old[1]);
      await saveUser(u);
      return json({ picture: u.picture || "" });
    }
    if (p === "/api/profile/logout-all" && m === "POST") { // sai de todos os outros aparelhos
      await DB.prepare("DELETE FROM tokens WHERE uid=? AND h<>?").bind(uid, await h.sha256(bearer())).run();
      return empty();
    }
    if (p === "/api/profile/delete" && m === "POST") {
      const d = await body(req);
      if (!(await needPw(d.password))) return text("A password está errada.", 403);
      await deleteCourseUser(env, uid); // conta, progresso, vídeos e foto
      const q = [DB.prepare("DELETE FROM users WHERE uid=?").bind(uid), DB.prepare("DELETE FROM tokens WHERE uid=?").bind(uid)];
      if (d.comments) q.push(DB.prepare("DELETE FROM comments WHERE uid=?").bind(uid));
      await DB.batch(q);
      return empty();
    }
    return text("Pedido inválido", 400);
  }

  // ---------- curso (aluno) ----------
  if (p === "/api/course" && m === "GET") { // ?c=guitarra|piano (sem c: guitarra, mais a lista dos cursos)
    const C = COURSE_BY[url.searchParams.get("c") || "guitarra"];
    if (!C) return text("Curso não encontrado", 404);
    const [uid, u, email] = await student();
    const out = { id: C.id, title: C.title, summary: C.summary, pass: C.pass, lessons: outline(C), modules: C.modules || [], me: null,
      courses: COURSES.map((x) => ({ id: x.id, title: x.title, summary: x.summary, total: x.lessons.length })) };
    if (uid) {
      const prog = await progressOf(env, uid);
      out.me = { name: u.name, email };
      out.progress = Object.fromEntries(C.lessons.filter((l) => prog[l.id]).map((l) => [l.id, pubProg(prog[l.id], l)]));
      out.open = openUpTo(C, prog);
      out.stats = statsOf(C, prog);
      out.courses = COURSES.map((x) => ({ ...out.courses.find((y) => y.id === x.id), ...summaryOf(x, prog) }));
    }
    return json(out);
  }
  if (p === "/api/course/daily" && m === "GET") { // treino do dia: fica igual o dia todo
    const C = COURSE_BY[url.searchParams.get("c") || "guitarra"];
    if (!C) return text("Curso não encontrado", 404);
    const [uid] = await student();
    if (!uid) return text("Para fazer o curso tens de entrar na tua conta.", 401);
    const prog = await progressOf(env, uid), meta = prog[META] || (prog[META] = {}), t = today();
    const dl = (meta.daily ||= {}), cur = (dl[C.id] ||= { n: 0 });
    const valid = ([id, i]) => LESSON_AT[id] && liveOf(LESSON_AT[id][0].lessons[LESSON_AT[id][1]])[i];
    if (cur.d !== t || !(cur.items || []).length || !cur.items.every(valid)) {
      const items = pickDaily(C, prog, uid + C.id + t);
      if (items.length) { dl[C.id] = { n: cur.n || 0, d: t, items, done: cur.d === t && cur.full ? items.map(() => 1) : [], full: cur.d === t && cur.full }; await saveProg(env, uid, META, meta, nowISO()); }
    }
    const D = dl[C.id];
    return json({ items: (D.d === t ? D.items : []).map(([id, i], k) => { const L = C.lessons[LESSON_AT[id][1]], q = (prog[id] || {}).train; return { lesson: id, title: L.title, i, x: liveOf(L)[i], best: q && q[i] || null, done: !!(D.done || [])[k] }; }), stats: statsOf(C, prog) });
  }
  let mm = p.match(/^\/api\/course\/lesson\/([\w-]+)(?:\/(theory|quiz|hard|train|video))?$/);
  if (mm) {
    if (!LESSON_AT[mm[1]]) return text("Aula não encontrada", 404);
    const [C, idx] = LESSON_AT[mm[1]], LESSONS = C.lessons;
    const L = LESSONS[idx], what = mm[2];
    const [uid, u] = await student();
    if (!uid) return text("Para fazer o curso tens de entrar na tua conta.", 401);
    const prog = await progressOf(env, uid);
    if (idx > openUpTo(C, prog)) return text("Esta aula abre quando enviares o vídeo da aula anterior.", 403);
    let cur = prog[L.id] || {};
    const now = nowISO();
    const reply = (extra) => { prog[L.id] = cur; return json({ ...extra, pct: pctOf(C, prog), stats: statsOf(C, prog) }); };

    if (!what && m === "GET")
      return json({ lesson: publicLesson(L), course: { id: C.id, title: C.title }, n: idx + 1, total: LESSONS.length, pass: C.pass, progress: pubProg(cur, L), pct: pctOf(C, prog), stats: statsOf(C, prog),
        prev: LESSONS[idx - 1] ? { id: LESSONS[idx - 1].id, title: LESSONS[idx - 1].title } : null,
        next: LESSONS[idx + 1] ? { id: LESSONS[idx + 1].id, title: LESSONS[idx + 1].title } : null });
    if (what === "theory" && m === "POST") {
      if (!cur.theory) { cur.theory = now; await saveProg(env, uid, L.id, cur, now); }
      await markDay(env, uid, prog, now);
      return reply(pubProg(cur, L));
    }
    if (what === "train" && m === "POST") { // resultado de um treino: guarda o melhor
      if (!(cur.quiz && cur.quiz.passed)) return text("Primeiro tens de passar nas perguntas.", 403);
      const d = await body(req), i = Number(d.i), pct = Math.round(Number(d.pct)), bpm = Math.round(Number(d.bpm) || 0), X = liveOf(L)[i];
      if (!X || !Number.isInteger(i) || !(pct >= 0 && pct <= 100) || bpm < 0 || bpm > 300) return text("Resultado inválido", 400);
      const old = (cur.train || {})[i] || [0, 0];
      cur.train = { ...cur.train, [i]: [Math.max(old[0], pct), pct >= PASS ? Math.max(old[1] || 0, bpm) : old[1] || 0] };
      await saveProg(env, uid, L.id, cur, now);
      await markDay(env, uid, prog, now);
      const meta = prog[META], D = (meta.daily || {})[C.id];
      if (pct >= PASS && D && D.d === today()) {
        const k = D.items.findIndex(([a, b]) => a === L.id && b === i);
        if (k >= 0 && !(D.done || [])[k]) {
          D.done = D.items.map((_, j) => (j === k || (D.done || [])[j] ? 1 : 0));
          if (!D.full && D.done.every(Boolean)) { D.full = 1; D.n = (D.n || 0) + 1; }
          await saveProg(env, uid, META, meta, now);
        }
      }
      return reply({ progress: pubProg(cur, L), daily: D && D.d === today() ? { done: D.done || [], full: !!D.full } : null });
    }
    if (what === "hard" && m === "POST") { // perguntas de desafio (opcionais; valem pontos e a 3.ª estrela)
      if (!(cur.quiz && cur.quiz.passed)) return text("Primeiro tens de passar nas perguntas da aula.", 403);
      const ans = (await body(req)).answers, H = L.hard || [];
      if (!H.length || !Array.isArray(ans) || ans.length !== H.length) return text("Responde a todas as perguntas.", 400);
      const ok = H.map((q, i) => Number(ans[i]) === q.a), score = ok.filter(Boolean).length, old = cur.hard || {};
      cur.hard = { score: Math.max(score, old.score || 0), total: H.length, passed: score === H.length || !!old.passed, tries: (old.tries || 0) + 1, t: now };
      await saveProg(env, uid, L.id, cur, now);
      await markDay(env, uid, prog, now);
      // a explicação só aparece nas que acertou
      return reply({ score, total: H.length, passed: score === H.length, results: H.map((x, i) => (ok[i] ? { ok: true, a: x.a, why: x.why } : { ok: false })), progress: pubProg(cur, L) });
    }
    if (what === "quiz" && m === "POST") {
      if (!cur.theory) return text("Lê primeiro a teoria.", 403);
      const ans = (await body(req)).answers;
      if (!Array.isArray(ans) || ans.length !== L.quiz.length) return text("Responde a todas as perguntas.", 400);
      const ok = L.quiz.map((q, i) => Number(ans[i]) === q.a);
      const score = ok.filter(Boolean).length, total = L.quiz.length, passed = score >= Math.ceil(total * C.pass);
      const q = cur.quiz || {}; // depois de passar, fica a melhor nota
      cur.quiz = { score: q.passed ? Math.max(score, q.score) : score, total, passed: passed || !!q.passed, tries: (q.tries || 0) + 1, t: now };
      await saveProg(env, uid, L.id, cur, now);
      // só depois de passar se mostram as respostas certas e as explicações
      const results = L.quiz.map((x, i) => (passed ? { ok: ok[i], a: x.a, why: x.why } : { ok: ok[i] }));
      await markDay(env, uid, prog, now);
      return reply({ score, total, passed, results, progress: pubProg(cur, L) });
    }
    if (what === "video" && m === "PUT") {
      if (!(cur.quiz && cur.quiz.passed)) return text("Primeiro tens de passar nas perguntas.", 403);
      const type = (req.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
      const ext = VIDEO_EXT[type];
      if (!ext) return text("Formato de vídeo não aceite (usa mp4, mov ou webm).", 415);
      if (Number(req.headers.get("Content-Length") || 0) > VIDEO_MAX) return text("O vídeo tem mais de 25 MB.", 413);
      const buf = await req.arrayBuffer();
      if (buf.byteLength > VIDEO_MAX) return text("O vídeo tem mais de 25 MB.", 413);
      if (buf.byteLength < 1000) return text("O vídeo está vazio.", 400);
      const key = `curso/${uid}/${L.id}/${rid(8)}.${ext}`;
      await env.MEDIA.put(key, buf, { metadata: { type } });
      cur = (await progressOf(env, uid))[L.id] || cur; // o envio demora: não apaga treinos feitos entretanto
      if (cur.video && cur.video.key) await env.MEDIA.delete(cur.video.key);
      const ex = url.searchParams.get("ex"), X = ex ? liveOf(L)[Number(ex)] : null; // que exercício aparece no vídeo (opcional)
      cur.video = { key, type, size: buf.byteLength, t: now, status: "pending", ...(X ? { ex: X.t } : {}) };
      await saveProg(env, uid, L.id, cur, now);
      ctx.waitUntil(h.push(env, `Vídeo novo no curso de ${C.id}: ${u.name}`, `Aula ${idx + 1}: ${L.title}`, ["movie_camera"], `${env.SITE}/admin#curso`));
      prog[L.id] = cur;
      await markDay(env, uid, prog, now);
      return reply({ progress: pubProg(cur, L), open: openUpTo(C, prog) });
    }
    if (what === "video" && m === "GET") {
      if (!cur.video) return text("Ainda sem vídeo", 404);
      const o = await env.MEDIA.get(cur.video.key, "stream");
      return o ? new Response(o, { headers: { "Content-Type": cur.video.type, "Cache-Control": "private, no-store" } }) : text("Vídeo não encontrado", 404);
    }
    return text("Pedido inválido", 400);
  }

  // ---------- curso (admin) ----------
  if (!p.startsWith("/api/course/admin")) return text("Pedido inválido", 400);
  if (!(await h.isAdmin(req, env))) return text("Acesso restrito", 401);
  if (p === "/api/course/admin" && m === "GET") {
    const accs = (await DB.prepare("SELECT a.email, a.uid, u.data FROM accounts a JOIN users u ON u.uid=a.uid").all()).results;
    const rows = (await DB.prepare("SELECT uid, lesson, t, data FROM progress").all()).results.filter((r) => LESSON_AT[r.lesson]);
    const by = {};
    for (const r of rows) (by[r.uid] ||= {})[r.lesson] = { ...pubProg(JSON.parse(r.data), LESSON_AT[r.lesson][0].lessons[LESSON_AT[r.lesson][1]]), t: r.t };
    const students = accs.map(({ email, uid, data }) => {
      const u = JSON.parse(data), prog = by[uid] || {};
      const last = Object.values(prog).map((x) => x.t).sort().pop() || "";
      return { uid, email, name: u.name, created: u.created, geo: u.geo || "", picture: u.picture || "", last, progress: prog };
    }).sort((a, b) => (b.last || b.created).localeCompare(a.last || a.created));
    // quem se inscreveu mas ainda não escreveu o código do email (guarda-se 2 dias); cada pessoa uma só vez
    const seen = new Set(students.map((s) => s.email)), waiting = [];
    for (const r of (await DB.prepare("SELECT email, created, data FROM pending WHERE created>? ORDER BY created DESC").bind(Date.now() - 2 * DAY).all()).results) {
      const q = JSON.parse(r.data);
      if (q.change || seen.has(r.email)) continue;
      seen.add(r.email); waiting.push({ email: r.email, name: q.name || "", created: r.created });
    }
    // lessons: todas as aulas (com o curso de cada uma); courses: os cursos, pela ordem
    return json({ lessons: COURSES.flatMap((C) => outline(C).map((l) => ({ ...l, course: C.id }))),
      courses: COURSES.map((C) => ({ id: C.id, title: C.title, lessons: C.lessons.map((l) => l.id) })), students, waiting });
  }
  if (p === "/api/course/admin/video" && m === "GET") {
    const r = await DB.prepare("SELECT data FROM progress WHERE uid=? AND lesson=?").bind(url.searchParams.get("uid") || "", url.searchParams.get("lesson") || "").first();
    const v = r && JSON.parse(r.data).video;
    const o = v && await env.MEDIA.get(v.key, "stream");
    return o ? new Response(o, { headers: { "Content-Type": v.type, "Cache-Control": "private, no-store" } }) : text("Vídeo não encontrado", 404);
  }
  if (p === "/api/course/admin/review" && m === "POST") {
    const d = await body(req);
    if (!["approved", "redo", "pending"].includes(d.status)) return text("Estado inválido", 400);
    const r = await DB.prepare("SELECT data FROM progress WHERE uid=? AND lesson=?").bind(String(d.uid || ""), String(d.lesson || "")).first();
    const cur = r && JSON.parse(r.data);
    if (!cur || !cur.video) return text("Sem vídeo para rever", 404);
    cur.video = { ...cur.video, status: d.status, note: String(d.note || "").trim().slice(0, 2000), reviewed: nowISO() };
    await DB.prepare("UPDATE progress SET data=? WHERE uid=? AND lesson=?").bind(JSON.stringify(cur), d.uid, d.lesson).run();
    return empty();
  }
  if (p === "/api/course/admin/password" && m === "POST") { // password temporária para quem se esqueceu
    const uid = String((await body(req)).uid || "");
    const acc = await DB.prepare("SELECT email, data FROM accounts WHERE uid=?").bind(uid).first();
    if (!acc) return text("Sem conta", 404);
    const pw = h.tokenUrlsafe(9).replace(/[-_]/g, "x");
    await DB.batch([
      DB.prepare("UPDATE accounts SET data=? WHERE uid=?").bind(JSON.stringify({ ...JSON.parse(acc.data), ...(await newPw(pw)) }), uid),
      DB.prepare("DELETE FROM tokens WHERE uid=?").bind(uid)]);
    return json({ email: acc.email, password: pw });
  }
  return text("Pedido inválido", 400);
}
