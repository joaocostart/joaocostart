/* Adaptador do admin para o site sem servidor próprio (GitHub Pages + Cloudflare).
 * O admin.html continua igual e faz pedidos a /api/...; este script apanha-os:
 *  - conteúdo (introdução, foto, escritas/músicas/podcast, opiniões): gravado no Worker;
 *    o GitHub Actions copia-o para o repositório e publica o site de 5 em 5 minutos;
 *  - estatísticas de visitas e lista de comentários: calculadas aqui no browser;
 *  - o resto (comentários, utilizadores, etiquetas, links, notificações): Worker da Cloudflare.
 * Entra-se com utilizador e password (criados na 1.ª entrada).
 */
(() => {
  const API = window.API_BASE || "https://api.joaocostart.com";
  const SECTIONS = ["musica", "escrita", "podcast"];
  const KINDS = {}; "jpg jpeg png webp gif".split(" ").forEach((e) => (KINDS[e] = "image"));
  "mp4 webm m4v".split(" ").forEach((e) => (KINDS[e] = "video")); "mp3 m4a ogg wav aac opus flac".split(" ").forEach((e) => (KINDS[e] = "audio"));
  const AUDIO_EXT = new Set("mp3 m4a ogg wav webm opus mp4 aac flac".split(" "));
  const SESSION_GAP = 30 * 60;
  const realFetch = window.fetch.bind(window);

  // ---------- credenciais (guardadas só neste browser) ----------
  const creds = () => { try { const c = JSON.parse(localStorage.getItem("adm") || "null"); return c && c.user ? c : null; } catch { return null; } };
  const basic = (c) => "Basic " + btoa(unescape(encodeURIComponent(c.user + ":" + c.pw)));
  function loginForm(msg, setup) {
    const cur = document.getElementById("adm-login");
    if (cur) { if (msg) cur.querySelector("p").textContent = msg; return; }
    document.documentElement.style.overflow = "hidden";
    const d = document.createElement("div");
    d.id = "adm-login";
    d.style.cssText = "position:fixed;inset:0;z-index:99999;background:#2a1b13;color:#f1e6cf;font:18px EB Garamond,Georgia,serif;display:flex;align-items:center;justify-content:center";
    const inp = "width:100%;padding:10px;margin-top:4px;box-sizing:border-box";
    const pwField = (name, label) => `<label>${label}<input name=${name} type=password required minlength=${setup ? 8 : 1} autocomplete=${setup ? "new-password" : "current-password"} style="${inp}"></label>`;
    d.innerHTML = `<form style="width:min(380px,90vw);display:grid;gap:12px">
      <h2 style="margin:0 0 4px;font:400 34px La Belle Aurore,cursive">${setup ? "Criar o acesso ao admin" : "Entrar no admin"}</h2>
      <p style="margin:0;color:#e8a08a">${msg || ""}</p>
      <label>Utilizador<input name=user required autocomplete=username autocapitalize=none style="${inp}"></label>
      ${pwField("pw", setup ? "Password (mínimo 8 caracteres)" : "Password")}
      <button style="padding:10px;font-size:16px">${setup ? "Criar e entrar" : "Entrar"}</button></form>`;
    document.body.appendChild(d);
    d.querySelector("input").focus();
    const say = (t) => (d.querySelector("p").textContent = t);
    d.querySelector("form").onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target, c = { user: f.user.value.trim(), pw: f.pw.value };
      if (setup) {
        const r = await realFetch(API + "/api/setup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(c) }).catch(() => ({}));
        if (!r.ok) return say(r.text ? await r.text() : "Sem ligação ao servidor (api.joaocostart.com).");
      }
      const r = await realFetch(API + "/api/check", { headers: { Authorization: basic(c) } }).catch(() => ({}));
      if (!r.ok) return say(r.status === 401 ? "Utilizador ou password errados." : "Sem ligação ao servidor (api.joaocostart.com).");
      localStorage.setItem("adm", JSON.stringify(c));
      location.reload();
    };
  }
  async function askLogin(msg) { // primeira vez de sempre: criar o acesso; depois: entrar
    const r = await realFetch(API + "/api/check").catch(() => null);
    const d = r && r.status === 200 ? await r.json().catch(() => ({})) : {};
    loginForm(msg, !!d.setup);
  }
  window.admLogout = () => { localStorage.removeItem("adm"); location.reload(); };
  // ficheiros acabados de carregar ainda não estão no site: mostra-os a partir do Worker
  document.addEventListener("error", (e) => {
    const el = e.target, src = el && (el.getAttribute && el.getAttribute("src"));
    const m = src && src.match(/^\/media\/([0-9a-f]{32}\.[a-z0-9]{2,5})/);
    if (m) el.src = `${API}/api/media/${m[1]}`;
  }, true);
  if (!creds()) { document.addEventListener("DOMContentLoaded", () => askLogin()); }

  // ---------- conteúdo guardado no Worker (o GitHub Actions copia-o para o site de 5 em 5 min) ----------
  const auth = () => ({ Authorization: basic(creds()) });
  async function readJSON(path, def) { // path: data/site.json | data/items.json | data/posts.json
    const name = path.replace(/^data\/|\.json$/g, "");
    const r = await realFetch(`${API}/api/content/${name}?t=${Date.now()}`, { cache: "no-store" });
    if (r.status === 404) return def;
    if (!r.ok) throw new Error(`Servidor ${r.status}`);
    try { return (await r.json()) ?? def; } catch { return def; }
  }
  const dump = (o) => JSON.stringify(o, null, 1);

  // envia um ficheiro com indicação de progresso (para "A enviar 37%")
  const PART = 20 * 1024 * 1024, MAX = 95 * 1024 * 1024; // iguais aos do Worker (MEDIA_PART, MEDIA_MAX)
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function putMedia(name, blob, onProgress) { // os grandes vão em partes; a 1.ª segue no fim e fecha o ficheiro
    const n = Math.max(1, Math.ceil(blob.size / PART));
    let done = 0;
    for (let k = 1; k <= n; k++) {
      const i = k % n, b = n === 1 ? blob : blob.slice(i * PART, (i + 1) * PART);
      for (let go = 1; ; go++) {
        try { await putPart(name + (n > 1 ? `?part=${i}&parts=${n}&size=${blob.size}` : ""), b, onProgress && ((l) => onProgress(done + l, blob.size))); break; }
        catch (e) { if (go === 4 || !e.retry) throw e; await sleep(go * 2000); } // falhou a rede: tenta de novo só esta parte
      }
      done += b.size;
    }
  }
  function putPart(name, blob, onProgress) {
    return new Promise((ok, bad) => {
      const x = new XMLHttpRequest.__real();
      x.open("PUT", `${API}/api/media/${name}`);
      x.setRequestHeader("Authorization", basic(creds()));
      if (onProgress) x.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded, e.total);
      x.onload = () => (x.status < 300 ? ok() : bad(Object.assign(new Error(x.responseText || "Erro " + x.status), { retry: x.status >= 500 })));
      x.onerror = () => bad(Object.assign(new Error("Erro de ligação ao servidor"), { retry: true }));
      x.send(blob);
    });
  }
  // grava as alterações no Worker. files: {caminho: Blob (ficheiro novo) | string (JSON) | null (apagar)}
  async function commit(files, message, onProgress) {
    const entries = Object.entries(files);
    const blobs = entries.filter(([, v]) => v instanceof Blob);
    for (const [, b] of blobs) if (b.size > MAX) throw new Error(`"${b.name || "ficheiro"}" tem ${Math.round(b.size / 1048576)} MB — o máximo é 95 MB. Comprime o vídeo/áudio.`);
    const total = blobs.reduce((n, [, b]) => n + b.size, 0) || 1;
    let done = 0;
    for (const [path, v] of blobs) { // 1.º os ficheiros
      await putMedia(path.split("/").pop(), v, onProgress ? (l, t) => onProgress((done + (l / t) * v.size) / total) : null);
      done += v.size;
    }
    for (const [path, v] of entries) { // depois o texto (introdução / listas)
      if (typeof v !== "string") continue;
      const r = await realFetch(`${API}/api/content/${path.replace(/^data\/|\.json$/g, "")}`, { method: "PUT", headers: { ...auth(), "Content-Type": "application/json" }, body: v });
      if (r.status === 401) { localStorage.removeItem("adm"); askLogin("Entra outra vez."); }
      if (!r.ok) throw new Error(await r.text());
    }
    for (const [path, v] of entries) if (v === null) // por fim, apaga os ficheiros substituídos
      await realFetch(`${API}/api/media/${path.split("/").pop()}`, { method: "DELETE", headers: auth() });
    if (window.toast) setTimeout(() => window.toast("Guardado ✓ — já aparece no site"), 2700);
  }
  const UP = (name) => `data/uploads/${name}`;
  const newName = (ext) => crypto.randomUUID().replace(/-/g, "") + "." + ext;
  const id8 = () => crypto.randomUUID().replace(/-/g, "").slice(0, 8);
  const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon" }).format(new Date());
  const extOf = (f) => (f && f.name && f.name.includes(".") ? f.name.split(".").pop().toLowerCase().replace(/^(mov|qt)$/, "mp4") : ""); // os .mov do iPhone são mp4 com outro nome
  const isFile = (f) => f instanceof File && f.name && f.size >= 0;

  // ---------- Worker ----------
  const worker = (path, opts = {}) => realFetch(API + path, { ...opts, headers: { ...(opts.headers || {}), Authorization: basic(creds()) } });
  const counts = async () => { try { return await (await realFetch(API + "/api/counts")).json(); } catch { return {}; } };

  // ---------- respostas ----------
  const R = (body, status = 200, type = "application/json") =>
    new Response(body === null ? null : typeof body === "string" ? body : JSON.stringify(body), { status, headers: { "Content-Type": type } });
  const err = (msg, status = 400) => R(msg, status, "text/plain");

  // ---------- conteúdo ----------
  async function getSite() {
    return R({ name: "O teu nome", intro: "Escreve aqui a tua introdução, em /admin.", ...(await readJSON("data/site.json", {})) });
  }
  async function setSite(d) {
    const s = await readJSON("data/site.json", {});
    Object.assign(s, { name: String(d.name || "").slice(0, 80), intro: String(d.intro || "").slice(0, 3000), intro_en: String(d.intro_en || "").slice(0, 3000) });
    for (const k of ["instagram", "facebook"]) { const v = String(d[k] || "").trim().slice(0, 300); s[k] = /^https:\/\//.test(v) ? v : ""; }
    await commit({ "data/site.json": dump(s) }, "Admin: introdução");
    return R(null, 204);
  }
  async function setPhoto(fd, del) {
    const s = await readJSON("data/site.json", {});
    const files = {};
    if (s.photo) files[UP(s.photo)] = null;
    if (del) delete s.photo;
    else {
      const f = fd.get("file");
      if (KINDS[extOf(f)] !== "image") return err("Escolhe uma imagem");
      s.photo = newName(extOf(f));
      files[UP(s.photo)] = f;
    }
    files["data/site.json"] = dump(s);
    await commit(files, del ? "Admin: remove foto" : "Admin: foto");
    return R(null, 204);
  }
  async function getItems(sec) {
    const [items, n] = await Promise.all([readJSON("data/items.json", []), counts()]);
    const out = items.map((i) => ({ ...i, comments: n[`${i.section}/${i.id}`] || 0 }));
    return R(sec ? out.filter((i) => i.section === sec) : out);
  }
  async function saveItem(fd, iid, prog) {
    const g = (k) => String(fd.get(k) || "");
    const sec = g("section"), txt = sec === "escrita"; // escritas: só texto
    const f = txt ? null : fd.get("file"), au = txt ? null : fd.get("audio"), cv = txt ? null : fd.get("cover");
    const url = txt ? "" : g("media_url").trim().slice(0, 2000), hasCv = isFile(cv) && cv.size > 0;
    if (url && !/^https?:\/\//i.test(url)) return err("O link tem de começar por http:// ou https://");
    if (hasCv && KINDS[extOf(cv)] !== "image") return err("A capa tem de ser jpg, png, webp ou gif");
    const ext = isFile(f) ? extOf(f) : "", aext = isFile(au) ? extOf(au) : "";
    if (txt && !g("text").trim()) return err("Escreve o texto da escrita");
    if (aext && !AUDIO_EXT.has(aext)) return err("O áudio tem de ser mp3, m4a, ogg, wav, aac, opus ou flac");
    if (!SECTIONS.includes(sec) || (ext && !KINDS[ext])) return err(iid ? "Secção ou formato inválido" : "Escolhe a secção e um ficheiro (imagem, vídeo, áudio) ou escreve o texto");
    const items = await readJSON("data/items.json", []);
    const files = {};
    const fields = { section: sec, title: g("title").trim().slice(0, 120), title_en: g("title_en").trim().slice(0, 120),
      text: g("text").trim().slice(0, 20000), text_en: g("text_en").trim().slice(0, 20000) };
    let item, old = {};
    if (!iid) {
      if (!ext && !fields.text && !aext && !url) return err("Escolhe um ficheiro (imagem, vídeo, áudio), cola um link ou escreve o texto");
      if (!fields.title) return err("Escreve um título");
      const name = ext ? newName(ext) : "", aname = aext ? newName(aext) : "";
      if (name) files[UP(name)] = f;
      if (aname) files[UP(aname)] = au;
      item = { id: id8(), ...fields, file: name, kind: ext ? KINDS[ext] : "text", audio: aname, date: today() };
      items.unshift(item);
    } else {
      item = items.find((i) => i.id === iid);
      if (!item) return err("Item não encontrado", 404);
      old = { ...item };
      Object.assign(item, fields);
      if (txt) { for (const k of ["file", "audio"]) if (item[k]) { files[UP(item[k])] = null; item[k] = ""; } item.kind = "text"; }
      if (aext) { if (item.audio) files[UP(item.audio)] = null; item.audio = newName(aext); files[UP(item.audio)] = au; }
      else if (g("remove_audio") === "1" && item.audio) { files[UP(item.audio)] = null; item.audio = ""; }
      if (g("remove_file") === "1" && (item.text || item.audio || url) && !ext && item.file) { files[UP(item.file)] = null; item.file = ""; item.kind = "text"; }
      if (ext) { if (item.file) files[UP(item.file)] = null; item.file = newName(ext); item.kind = KINDS[ext]; files[UP(item.file)] = f; }
    }
    // capa: a que veio do vídeo/áudio (ou escolhida no admin); senão a do link
    if (fd.get("remove_cover") === "1" || txt || (!hasCv && ((old.url && url !== old.url) || (old.kind === "video" && item.kind !== "video")))) delete item.cover;
    if (url) await applyLink(item, old, url, hasCv, files); else for (const k of ["url", "embed", "link_title"]) delete item[k];
    if (hasCv) { item.cover = newName(extOf(cv)); files[UP(item.cover)] = cv; }
    if (old.cover && old.cover !== item.cover) files[UP(old.cover)] = null;
    files["data/items.json"] = dump(items);
    await commit(files, `Admin: ${iid ? "edita" : "publica"} "${item.title}"`, prog);
    return R(item);
  }
  async function delItem(iid) {
    const items = await readJSON("data/items.json", []);
    const gone = items.filter((i) => i.id === iid);
    const files = { "data/items.json": dump(items.filter((i) => i.id !== iid)) };
    for (const i of gone) for (const k of ["file", "audio", "cover"]) if (i[k]) files[UP(i[k])] = null;
    await commit(files, "Admin: apaga item");
    for (const i of gone) await worker(`/api/comments?page=${encodeURIComponent(`${i.section}/${i.id}`)}`, { method: "DELETE" });
    return R(null, 204);
  }

  function embedFor(url) {
    let m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);
    if (m) return { kind: "video", src: `https://www.youtube-nocookie.com/embed/${m[1]}`, thumb: `https://img.youtube.com/vi/${m[1]}/maxresdefault.jpg`, thumb2: `https://img.youtube.com/vi/${m[1]}/hqdefault.jpg` };
    m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (m) return { kind: "video", src: `https://player.vimeo.com/video/${m[1]}` };
    m = url.match(/open\.spotify\.com\/(?:intl-[\w-]+\/)?(track|album|playlist|episode|show|artist)\/(\w+)/);
    if (m) return { kind: ["track", "episode"].includes(m[1]) ? "spotify" : "spotify-big", src: `https://open.spotify.com/embed/${m[1]}/${m[2]}` };
    return null;
  }
  async function downloadImage(url, files) {
    try {
      const r = await worker("/api/fetchimg?url=" + encodeURIComponent(url));
      if (!r.ok) return null;
      const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" }[(r.headers.get("Content-Type") || "").split(";")[0]];
      const b = await r.blob();
      if (!ext || b.size > 10_000_000) return null;
      const name = newName(ext);
      files[UP(name)] = b;
      return name;
    } catch { return null; }
  }
  // junta a uma obra ou opinião o leitor (YouTube, Spotify…), o título e a imagem do link
  async function applyLink(o, old, url, hasCover, files) {
    o.url = url;
    if (url === old.url) { for (const k of ["embed", "link_title"]) if (old[k]) o[k] = old[k]; return; }
    delete o.embed; delete o.link_title;
    const emb = embedFor(url);
    if (emb) o.embed = { kind: emb.kind, src: emb.src };
    const meta = emb && emb.thumb ? {} : await (await worker("/api/meta?url=" + encodeURIComponent(url))).json().catch(() => ({}));
    if (meta.title) o.link_title = meta.title.slice(0, 300);
    const thumb = (emb || {}).thumb || meta.image;
    if (thumb && !hasCover) o.cover = (await downloadImage(thumb, files)) || (emb && emb.thumb2 && (await downloadImage(emb.thumb2, files))) || o.cover;
  }
  async function getPosts() {
    const [posts, n] = await Promise.all([readJSON("data/posts.json", []), counts()]);
    return R(posts.map((p) => ({ ...p, comments: n[`opinioes/${p.id}`] || 0 })));
  }
  async function savePost(fd, pid, prog) {
    const posts = await readJSON("data/posts.json", []);
    let old = {};
    if (pid) { old = posts.find((p) => p.id === pid); if (!old) return err("Opinião não encontrada", 404); }
    const g = (k, n) => String(fd.get(k) || "").trim().slice(0, n);
    const up = (k) => (isFile(fd.get(k)) && fd.get(k).name ? fd.get(k) : null);
    const mtype = g("media_type", 10), url = g("media_url", 2000);
    const mfile = up("media_file"), cover = up("cover"), audio = up("audio"), music = up("music");
    if (!["none", "image", "video", "link"].includes(mtype)) return err("Tipo de media inválido");
    if (url && !/^https?:\/\//i.test(url)) return err("O link tem de começar por http:// ou https://");
    const keepFile = old.media_type === mtype ? old.file : null;
    const fileKind = mfile ? KINDS[extOf(mfile)] : KINDS[(keepFile || "").split(".").pop()];
    if (mtype === "image" && fileKind !== "image") return err("Escolhe uma imagem (jpg, png, webp, gif)");
    if (mtype === "video" && !url && fileKind !== "video") return err("Escolhe um vídeo (mp4, webm, m4v) ou cola um link do YouTube/Vimeo");
    if (mtype === "link" && !url) return err("Cola o link");
    if (cover && KINDS[extOf(cover)] !== "image") return err("A imagem de capa tem de ser jpg, png, webp ou gif");
    if (audio && !AUDIO_EXT.has(extOf(audio))) return err("Formato de áudio inválido");
    if (music && !AUDIO_EXT.has(extOf(music))) return err("A música tem de ser mp3, m4a, ogg, wav, aac, opus ou flac");
    const text = g("text", 20000), title = g("title", 160);
    const keepAudio = fd.get("remove_audio") !== "1" ? old.audio : null;
    if (!title || !(text || audio || keepAudio)) return err("Escreve um título e a tua opinião (texto ou áudio)");
    const files = {};
    const store = (f) => { const n = newName(extOf(f)); files[UP(n)] = f; return n; };
    const post = { id: old.id || id8(), date: old.date || today(), title, title_en: g("title_en", 160), text, text_en: g("text_en", 20000), media_type: mtype };
    if (["image", "video"].includes(mtype) && !(mtype === "video" && url)) {
      if (mfile) post.file = store(mfile); else if (keepFile) post.file = keepFile;
    }
    if (fd.get("remove_cover") !== "1" && old.cover) post.cover = old.cover;
    if (["video", "link"].includes(mtype) && url) {
      await applyLink(post, old, url, !!cover, files);
    } else if (["none", "image"].includes(mtype) && !cover && post.cover && old.url) delete post.cover;
    if (cover) post.cover = store(cover);
    if (!post.cover) delete post.cover;
    if (audio) post.audio = store(audio); else if (keepAudio) post.audio = keepAudio;
    if (music) post.music = store(music); else if (old.music && fd.get("remove_music") !== "1") post.music = old.music;
    const used = new Set(["file", "cover", "audio", "music"].map((k) => post[k]).filter(Boolean));
    for (const k of ["file", "cover", "audio", "music"]) if (old[k] && !used.has(old[k])) files[UP(old[k])] = null;
    const list = pid ? posts.map((p) => (p.id === pid ? post : p)) : [post, ...posts];
    files["data/posts.json"] = dump(list);
    await commit(files, `Admin: ${pid ? "edita" : "publica"} opinião "${post.title}"`, prog);
    return R(post);
  }
  async function delPost(pid) {
    const posts = await readJSON("data/posts.json", []);
    const gone = posts.filter((p) => p.id === pid);
    const files = { "data/posts.json": dump(posts.filter((p) => p.id !== pid)) };
    for (const p of gone) for (const k of ["file", "cover", "audio", "music"]) if (p[k]) files[UP(p[k])] = null;
    await commit(files, "Admin: apaga opinião");
    if (gone.length) await worker(`/api/comments?page=${encodeURIComponent("opinioes/" + pid)}`, { method: "DELETE" });
    return R(null, 204);
  }

  // ---------- comentários (lista do admin) ----------
  const SECTION_NAMES = { musica: "música", escrita: "escrita", podcast: "podcast", opinioes: "opinião" };
  async function allComments() {
    const r = await worker("/api/comments/all");
    if (!r.ok) return r;
    const [cs, items, posts] = await Promise.all([r.json(), readJSON("data/items.json", []), readJSON("data/posts.json", [])]);
    const title = (k) => { const [s, id] = k.split("/"); const x = (s === "opinioes" ? posts : items.filter((i) => i.section === s)).find((x) => x.id === id); return x ? x.title : null; };
    const out = cs.map((c) => ({ ...c, section: SECTION_NAMES[c.page.split("/")[0]] || "", post_title: title(c.page) || "(página apagada)" }));
    const n = {}; out.forEach((c) => (n[c.page] = (n[c.page] || 0) + 1));
    const pages = posts.map((p) => ({ page: `opinioes/${p.id}`, section: "opinião", title: p.title }))
      .concat(items.map((i) => ({ page: `${i.section}/${i.id}`, section: SECTION_NAMES[i.section] || i.section, title: i.title })));
    pages.forEach((p) => (p.count = n[p.page] || 0));
    return R({ comments: out, pages: pages.sort((a, b) => b.count - a.count) });
  }

  // ---------- estatísticas de visitas (o que o app.py fazia em /api/visits) ----------
  const T = (s) => Date.parse(s + "Z") / 1000;
  const lisbon = (d) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Lisbon", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).format(d).replace(" ", "T");
  const uaApp = (ua) => { for (const [k, n] of [["Instagram", "app do Instagram"], ["FBAN", "app do Facebook"], ["FBAV", "app do Facebook"], ["FB_IAB", "app do Facebook"], ["Messenger", "Messenger"], ["musical_ly", "TikTok"], ["BytedanceWebview", "TikTok"], ["LinkedInApp", "LinkedIn"]]) if (ua.includes(k)) return n; return ""; };
  const REF_NAMES = [["facebook.", "Facebook"], ["fb.", "Facebook"], ["instagram.", "Instagram"], ["google.", "Google"], ["bing.", "Bing"], ["duckduckgo.", "DuckDuckGo"], ["whatsapp", "WhatsApp"], ["wa.me", "WhatsApp"], ["t.co", "X/Twitter"], ["twitter.", "X/Twitter"], ["tiktok.", "TikTok"], ["youtube.", "YouTube"], ["linkedin.", "LinkedIn"]];
  function sourceOf(r) {
    if (r.tag) return `link para ${r.tag}`;
    const app = uaApp(r.ua || ""), host = r.ref ? r.ref.replace(/^https?:\/\/(www\.|m\.|l\.|lm\.)?([^/]+).*/, "$2") : "";
    const f = REF_NAMES.find(([k]) => host.includes(k)), name = f ? f[1] : host;
    if (app && (!name || app.toLowerCase().includes(name.toLowerCase()))) return app;
    return name ? name + (app ? ` (${app})` : "") : app || "direto";
  }
  function visitorStats(rows) {
    const st = {}, last = {};
    let n = 0;
    for (const r of [...rows].sort((a, b) => (a.t < b.t ? -1 : 1))) {
      const v = r.vid; if (!v) continue;
      const x = st[v] || (st[v] = { vid: v, n: ++n, visits: 0, who: "", first: r.t, last: r.t, geo: "", dev: "", model: "", isp: "" });
      if (!(v in last) || T(r.t) - last[v] > SESSION_GAP) x.visits++;
      last[v] = T(r.t);
      Object.assign(x, { last: r.t, geo: r.geo || x.geo, dev: r.dev || x.dev, model: r.model || x.model, isp: r.isp || x.isp, who: r.who || x.who });
    }
    return st;
  }
  const isMe = (r, labels) => !!((labels[`vid:${r.vid}`] || {}).me || (labels[`ip:${r.ip}`] || {}).me || (r.ip4 && (labels[`ip:${r.ip4}`] || {}).me));
  // centros de dados: quase sempre robôs que fingem ser um browser (fica de fora quem passa por Akamai/Cloudflare/Fastly: é o iCloud Private Relay)
  const HOSTING = /amazon|\baws\b|google (llc|cloud)|microsoft|digitalocean|\bovh|hetzner|linode|oracle|contabo|vultr|choopa|alibaba|tencent|huawei cloud|leaseweb|scaleway|datacamp|m247|facebook|meta platforms|censys|palo alto|hostinger|ionos|bytedance|apple bot/i;
  // junta as visitas da mesma pessoa (mesmo nome em vários aparelhos, ou o mesmo browser)
  function peopleOf(ss) {
    const by = new Map();
    for (const s of ss) { // da mais recente para a mais antiga
      const pid = s.me ? "eu" : s.named ? "n:" + s.who.toLowerCase() : s.key;
      let p = by.get(pid);
      if (!p) by.set(pid, (p = { pid, who: s.me ? "Tu" : s.who, me: s.me, named: s.named, last: s.end, sessions: [], secs: 0, mins: 0, bot: true }));
      p.sessions.push(s); p.first = s.start; if (s.end > p.last) p.last = s.end;
      p.secs += s.eng ? s.eng.secs : 0; p.mins += (T(s.end) - T(s.start)) / 60;
      if (s.named || s.me || (s.eng && s.eng.secs > 3) || !HOSTING.test(s.isp)) p.bot = false;
    }
    return [...by.values()].sort((a, b) => (a.last < b.last ? 1 : -1));
  }
  function sessionsOf(rows, labels, items, posts) {
    const titles = { opinioes: Object.fromEntries(posts.map((p) => [p.id, p.title])) };
    items.forEach((i) => ((titles[i.section] ||= {})[i.id] = i.title));
    const pname = (path) => { const [a, b] = path.replace(/^\/+|\/+$/g, "").split("/"); const n = { musica: "Música", opinioes: "Opiniões" }[a] || a.charAt(0).toUpperCase() + a.slice(1); return !a ? "Início" : b ? `${n}: ${(titles[a] || {})[b] || b}` : n; };
    const vs = visitorStats(rows), tagOf = {};
    rows.forEach((r) => { if (r.vid && r.tag) tagOf[r.vid] = r.tag; });
    const out = [], open = {};
    for (const r of [...rows].sort((a, b) => (a.t < b.t ? -1 : 1))) {
      const key = r.vid || `${r.ip}|${r.dev}`, t = T(r.t);
      let s = open[key];
      if (!s || t - s._t > SESSION_GAP) {
        const lab = (r.vid ? labels[`vid:${r.vid}`] : null) || labels[`ip:${r.ip}`] || (r.ip4 && labels[`ip:${r.ip4}`]) || {};
        const v = vs[r.vid] || null;
        const known = lab.name || r.tag || tagOf[r.vid] || r.who || (v && v.who);
        s = { start: r.t, end: r.t, who: known || (v ? `Visitante nº ${v.n}` : "Visitante (antigo, sem número)"), named: !!known, me: !!lab.me,
          vid: r.vid || "", vn: v ? v.n : null, ip: r.ip, geo: r.geo || "", isp: r.isp || "", dev: r.dev, model: r.model || "",
          source: sourceOf(r), pages: [], _t: t, key, rdns: r.rdns || "", screen: r.screen || "", lang: r.lang || "", tz: r.tz || "", ip4: r.ip4 || "", r };
        open[key] = s; out.push(s);
      }
      s._t = t; s.end = r.t; s.model = s.model || r.model || "";
      for (const k of ["screen", "lang", "tz"]) s[k] = s[k] || r[k] || "";
      if (r.eng) { const e = (s.eng ||= { secs: 0, scroll: {}, links: [], plays: [], gpu: "", bat: "" }); e.secs += r.eng.secs || 0;
        e.scroll[pname(r.path)] = Math.max(e.scroll[pname(r.path)] || 0, r.eng.scroll || 0); e.links.push(...(r.eng.links || [])); e.plays.push(...(r.eng.plays || []));
        e.gpu ||= r.eng.gpu || ""; e.bat ||= r.eng.bat || ""; }
      if (r.who && !s.named) { s.who = r.who; s.named = true; }
      const pg = pname(r.path);
      if (!s.pages.length || s.pages[s.pages.length - 1] !== pg) s.pages.push(pg);
    }
    out.forEach((s) => delete s._t);
    return out;
  }
  const most = (arr, n) => { const c = {}; arr.forEach((x) => (c[x] = (c[x] || 0) + 1)); return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, n); };
  let raw = null; // depois da 1.ª vez só pede as últimas 2 horas
  async function rawVisits() {
    const since = raw ? lisbon(new Date(Date.now() - 72e5)) : "";
    const r = await worker("/api/visits/raw" + (since ? "?since=" + since : ""));
    if (!r.ok) return r;
    const d = await r.json();
    raw = { ...d, rows: raw ? raw.rows.filter((x) => x.t < since).concat(d.rows.filter((x) => x.t >= since)) : d.rows };
    return null;
  }
  async function visits(hide) {
    const bad = await rawVisits();
    if (bad) return bad;
    const { rows, labels, you } = raw;
    const [items, posts] = await Promise.all([readJSON("data/items.json", []), readJSON("data/posts.json", [])]);
    const all = sessionsOf(rows, labels, items, posts).reverse(), people = peopleOf(all);
    const real = people.filter((p) => !p.bot && !(hide && p.me)), ok = new Set(real.flatMap((p) => p.sessions.map((s) => s.key)));
    const kept = rows.filter((r) => ok.has(r.vid || `${r.ip}|${r.dev}`)), now = Date.now();
    const back = (days) => lisbon(new Date(now - days * 864e5));
    const summary = (days) => { const t = back(days), ps = real.filter((p) => p.last >= t); return { views: kept.filter((r) => r.t >= t).length, people: ps.length, fresh: ps.filter((p) => p.first >= t).length }; };
    const days = {}; real.forEach((p) => new Set(p.sessions.map((s) => s.start.slice(0, 10))).forEach((d) => (days[d] = (days[d] || 0) + 1)));
    const by = (f, n) => most(real.map((p) => f(p.sessions[0])).filter(Boolean), n);
    return R({
      now: lisbon(new Date(now)), online: real.filter((p) => p.last >= lisbon(new Date(now - 3e5))).length,
      today: summary(1), week: summary(7), month: summary(30),
      people: people.filter((p) => !(hide && p.me)),
      pages: most(kept.map((r) => r.path).filter(Boolean), 10),
      refs: most(real.flatMap((p) => p.sessions.map((s) => s.source)), 10),
      devices: by((s) => s.dev, 8), countries: by((s) => s.geo.split(", ").pop(), 10), cities: by((s) => s.geo, 10),
      daily: Array.from({ length: 30 }, (_, k) => { const d = back(29 - k).slice(0, 10); return [d, days[d] || 0]; }),
      you, labels,
    });
  }

  // ---------- encaminhamento ----------
  async function handle(method, url, bodyIn, prog) {
    const u = new URL(url, location.href);
    if (!u.pathname.startsWith("/api/") || u.origin !== location.origin) return null;
    if (!creds()) { askLogin(); return err("Entra primeiro", 401); }
    const p = u.pathname, json = () => (typeof bodyIn === "string" ? JSON.parse(bodyIn || "{}") : {});
    let m;
    try {
      if (p === "/api/site") return method === "POST" ? await setSite(json()) : await getSite();
      if (p === "/api/photo") return await setPhoto(bodyIn, method === "DELETE");
      if (p === "/api/items" && method === "GET") return await getItems(u.searchParams.get("s"));
      if (p === "/api/items" && method === "POST") return await saveItem(bodyIn, null, prog);
      if ((m = p.match(/^\/api\/items\/(\w+)$/))) return method === "DELETE" ? await delItem(m[1]) : await saveItem(bodyIn, m[1], prog);
      if (p === "/api/posts" && method === "GET") return await getPosts();
      if (p === "/api/posts" && method === "POST") return await savePost(bodyIn, null, prog);
      if ((m = p.match(/^\/api\/posts\/(\w+)$/))) return method === "DELETE" ? await delPost(m[1]) : await savePost(bodyIn, m[1], prog);
      if (p === "/api/comments/all") return await allComments();
      if (p === "/api/visits") return await visits(u.searchParams.get("hide_me") === "1");
      const r = await worker(p + u.search, { method, body: bodyIn, headers: typeof bodyIn === "string" ? { "Content-Type": "application/json" } : {} });
      if (r.status === 401) { localStorage.removeItem("adm"); askLogin("A sessão terminou. Entra outra vez."); }
      return r;
    } catch (e) { return err("Erro: " + e.message, 500); }
  }

  window.fetch = async (input, init = {}) => {
    const url = typeof input === "string" ? input : input.url;
    const res = await handle((init.method || "GET").toUpperCase(), url, init.body);
    return res || realFetch(input, init);
  };

  // XMLHttpRequest usado nos formulários com barra de progresso
  const RealXHR = window.XMLHttpRequest;
  class ShimXHR {
    constructor() { this.upload = {}; this.status = 0; this.responseText = ""; this._h = {}; }
    open(method, url) { this._m = method.toUpperCase(); this._u = url; }
    setRequestHeader(k, v) { this._h[k] = v; }
    async send(b) {
      const res = await handle(this._m, this._u, b, (f) => this.upload.onprogress && this.upload.onprogress({ loaded: Math.round(f * 100), total: 100, lengthComputable: true }));
      if (!res) { // pedido normal
        const x = new RealXHR(); x.open(this._m, this._u);
        Object.entries(this._h).forEach(([k, v]) => x.setRequestHeader(k, v));
        x.upload.onprogress = this.upload.onprogress;
        x.onload = () => { this.status = x.status; this.responseText = x.responseText; this.onload && this.onload(); };
        x.onerror = () => this.onerror && this.onerror();
        return x.send(b);
      }
      this.status = res.status; this.responseText = await res.text();
      this.onload && this.onload();
    }
  }
  ShimXHR.__real = RealXHR;
  window.XMLHttpRequest = ShimXHR;
  XMLHttpRequest.__real = RealXHR;
})();
