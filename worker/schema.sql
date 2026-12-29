-- Base de dados D1 do site (comentários, registos, visitas e configurações)
CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS users (uid TEXT PRIMARY KEY, created TEXT, ip TEXT, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS tokens (h TEXT PRIMARY KEY, uid TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS comments (id TEXT PRIMARY KEY, page TEXT, uid TEXT, t TEXT, ip TEXT, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS visits (id INTEGER PRIMARY KEY AUTOINCREMENT, t TEXT, vid TEXT, ip TEXT, dev TEXT, uid TEXT, tag TEXT, data TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS visits_t ON visits(t);
CREATE INDEX IF NOT EXISTS visits_vid ON visits(vid);
CREATE INDEX IF NOT EXISTS comments_page ON comments(page);
CREATE INDEX IF NOT EXISTS tokens_uid ON tokens(uid);
-- curso de guitarra (o Worker também as cria sozinho na 1.ª utilização)
CREATE TABLE IF NOT EXISTS accounts (email TEXT PRIMARY KEY, uid TEXT NOT NULL UNIQUE, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS progress (uid TEXT NOT NULL, lesson TEXT NOT NULL, t TEXT, data TEXT NOT NULL, PRIMARY KEY (uid, lesson));
-- contas à espera da confirmação do email, e emails enviados nas últimas 24 h (limites)
CREATE TABLE IF NOT EXISTS pending (h TEXT PRIMARY KEY, email TEXT NOT NULL, created INTEGER NOT NULL, code TEXT NOT NULL, exp INTEGER NOT NULL, sent INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS mails (t INTEGER NOT NULL, email TEXT, ip TEXT);
