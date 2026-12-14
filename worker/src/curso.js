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
  ]);
  ready = true;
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

// o que o browser recebe do progresso (sem o nome do ficheiro no KV)
function pubProg(p) {
  if (!p) return {};
  const o = {};
  if (p.theory) o.theory = p.theory;
  if (p.quiz) o.quiz = { score: p.quiz.score, total: p.quiz.total, passed: !!p.quiz.passed, tries: p.quiz.tries || 0 };
  if (p.video) o.video = { t: p.video.t, size: p.video.size, type: p.video.type, status: p.video.status, note: p.video.note || "", reviewed: p.video.reviewed || "" };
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
  return { id: C.id, title: C.title, total: ls.length, sent, approved, open, started, pct: pctOf(C, prog), next: (ls.find((l, i) => i <= open && !(prog[l.id] && prog[l.id].video)) || ls[Math.min(open, ls.length - 1)]).id };
}
const publicLesson = (l) => ({ ...l, quiz: l.quiz.map(({ q, o, fig }) => (fig ? { q, o, fig } : { q, o })) });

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
  await env.DB.batch([env.DB.prepare("DELETE FROM accounts WHERE uid=?").bind(uid), env.DB.prepare("DELETE FROM progress WHERE uid=?").bind(uid)]);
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

  // ---------- contas ----------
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
    const ip = h.ipOf(req), now = nowISO();
    // quem já se registou para comentar (só com o nome) fica com a mesma conta
    let [uid, u] = await h.userFromToken(env, d.token);
    if (uid && await DB.prepare("SELECT 1 FROM accounts WHERE uid=?").bind(uid).first()) [uid, u] = [null, null];
    if (!uid) {
      if ((await DB.prepare("SELECT COUNT(*) n FROM users WHERE ip=? AND created>?").bind(ip, ago(86400)).first()).n >= 5)
        return text("Demasiados registos a partir desta rede. Tenta amanhã.", 429);
      uid = rid(4);
      u = { name, ig: "", email, created: now, provider: "email", ip, geo: h.geoOf(req) };
      await DB.prepare("INSERT INTO users(uid,created,ip,data) VALUES(?,?,?,?)").bind(uid, now, ip, JSON.stringify(u)).run();
    } else {
      u = { ...u, name, email, provider: "email" };
      await DB.prepare("UPDATE users SET data=? WHERE uid=?").bind(JSON.stringify(u), uid).run();
    }
    await DB.prepare("INSERT INTO accounts(email,uid,data) VALUES(?,?,?)").bind(email, uid, JSON.stringify({ ...(await newPw(pw)), created: now })).run();
    ctx.waitUntil((async () => {
      if ((await h.notifyCfg(env)).comments) await h.push(env, `Novo aluno no curso: ${name}`, email, ["guitar"], `${env.SITE}/admin#curso`);
    })());
    return session(uid, u, email);
  }
  if (p === "/api/auth/login" && m === "POST") {
    const d = await body(req);
    const ip = h.ipOf(req), now = nowISO(), fk = "login_fail:" + ip;
    const fails = (await h.kvGet(env, fk, [])).filter((t) => t > ago(15 * 60));
    if (fails.length >= 10) return text("Demasiadas tentativas. Espera 15 minutos.", 429);
    const email = cleanEmail(d.email);
    const acc = await DB.prepare("SELECT uid, data FROM accounts WHERE email=?").bind(email).first();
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
    const out = { id: C.id, title: C.title, summary: C.summary, pass: C.pass, lessons: outline(C), me: null,
      courses: COURSES.map((x) => ({ id: x.id, title: x.title, summary: x.summary, total: x.lessons.length })) };
    if (uid) {
      const prog = await progressOf(env, uid);
      out.me = { name: u.name, email };
      out.progress = Object.fromEntries(C.lessons.filter((l) => prog[l.id]).map((l) => [l.id, pubProg(prog[l.id])]));
      out.open = openUpTo(C, prog);
      out.courses = COURSES.map((x) => ({ ...out.courses.find((y) => y.id === x.id), ...summaryOf(x, prog) }));
    }
    return json(out);
  }
  let mm = p.match(/^\/api\/course\/lesson\/([\w-]+)(?:\/(theory|quiz|video))?$/);
  if (mm) {
    if (!LESSON_AT[mm[1]]) return text("Aula não encontrada", 404);
    const [C, idx] = LESSON_AT[mm[1]], LESSONS = C.lessons;
    const L = LESSONS[idx], what = mm[2];
    const [uid, u] = await student();
    if (!uid) return text("Para fazer o curso tens de entrar na tua conta.", 401);
    const prog = await progressOf(env, uid);
    if (idx > openUpTo(C, prog)) return text("Esta aula abre quando enviares o vídeo da aula anterior.", 403);
    const cur = prog[L.id] || {}, now = nowISO();

    if (!what && m === "GET")
      return json({ lesson: publicLesson(L), course: { id: C.id, title: C.title }, n: idx + 1, total: LESSONS.length, pass: C.pass, progress: pubProg(cur), pct: pctOf(C, prog),
        prev: LESSONS[idx - 1] ? { id: LESSONS[idx - 1].id, title: LESSONS[idx - 1].title } : null,
        next: LESSONS[idx + 1] ? { id: LESSONS[idx + 1].id, title: LESSONS[idx + 1].title } : null });
    if (what === "theory" && m === "POST") {
      if (!cur.theory) { cur.theory = now; await saveProg(env, uid, L.id, cur, now); }
      prog[L.id] = cur;
      return json({ ...pubProg(cur), pct: pctOf(C, prog) });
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
      prog[L.id] = cur;
      return json({ score, total, passed, results, progress: pubProg(cur), pct: pctOf(C, prog) });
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
      if (cur.video && cur.video.key) await env.MEDIA.delete(cur.video.key);
      cur.video = { key, type, size: buf.byteLength, t: now, status: "pending" };
      await saveProg(env, uid, L.id, cur, now);
      ctx.waitUntil(h.push(env, `Vídeo novo no curso de ${C.id}: ${u.name}`, `Aula ${idx + 1}: ${L.title}`, ["movie_camera"], `${env.SITE}/admin#curso`));
      prog[L.id] = cur;
      return json({ progress: pubProg(cur), open: openUpTo(C, prog), pct: pctOf(C, prog) });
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
    const rows = (await DB.prepare("SELECT uid, lesson, t, data FROM progress").all()).results;
    const by = {};
    for (const r of rows) (by[r.uid] ||= {})[r.lesson] = { ...pubProg(JSON.parse(r.data)), t: r.t };
    const students = accs.map(({ email, uid, data }) => {
      const u = JSON.parse(data), prog = by[uid] || {};
      const last = Object.values(prog).map((x) => x.t).sort().pop() || "";
      return { uid, email, name: u.name, created: u.created, geo: u.geo || "", last, progress: prog };
    }).sort((a, b) => (b.last || b.created).localeCompare(a.last || a.created));
    // lessons: todas as aulas (com o curso de cada uma); courses: os cursos, pela ordem
    return json({ lessons: COURSES.flatMap((C) => outline(C).map((l) => ({ ...l, course: C.id }))),
      courses: COURSES.map((C) => ({ id: C.id, title: C.title, lessons: C.lessons.map((l) => l.id) })), students });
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
