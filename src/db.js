import Database from 'better-sqlite3'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const db = new Database(join(__dirname, '../data/nova.db'))

export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS warns (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      guild_id  TEXT NOT NULL,
      user_id   TEXT NOT NULL,
      mod_id    TEXT NOT NULL,
      reason    TEXT NOT NULL,
      created_at INTEGER DEFAULT (unixepoch())
    );

    CREATE TABLE IF NOT EXISTS levels (
      guild_id  TEXT NOT NULL,
      user_id   TEXT NOT NULL,
      xp        INTEGER DEFAULT 0,
      level     INTEGER DEFAULT 0,
      messages  INTEGER DEFAULT 0,
      PRIMARY KEY (guild_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS giveaways (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      guild_id    TEXT NOT NULL,
      channel_id  TEXT NOT NULL,
      message_id  TEXT,
      prize       TEXT NOT NULL,
      winners     INTEGER DEFAULT 1,
      host_id     TEXT NOT NULL,
      ends_at     INTEGER NOT NULL,
      ended       INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS tickets (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      guild_id    TEXT NOT NULL,
      channel_id  TEXT NOT NULL,
      user_id     TEXT NOT NULL,
      status      TEXT DEFAULT 'open',
      created_at  INTEGER DEFAULT (unixepoch())
    );

    CREATE TABLE IF NOT EXISTS flames (
      guild_id    TEXT NOT NULL,
      user_id     TEXT NOT NULL,
      streak      INTEGER DEFAULT 0,
      longest     INTEGER DEFAULT 0,
      last_active INTEGER DEFAULT 0,
      PRIMARY KEY (guild_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS economy (
      guild_id  TEXT NOT NULL,
      user_id   TEXT NOT NULL,
      balance   INTEGER DEFAULT 0,
      bank      INTEGER DEFAULT 0,
      last_daily INTEGER DEFAULT 0,
      last_work  INTEGER DEFAULT 0,
      PRIMARY KEY (guild_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS shop (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      guild_id  TEXT NOT NULL,
      name      TEXT NOT NULL,
      price     INTEGER NOT NULL,
      role_id   TEXT,
      type      TEXT DEFAULT 'role'
    );

    CREATE TABLE IF NOT EXISTS inventory (
      guild_id  TEXT NOT NULL,
      user_id   TEXT NOT NULL,
      item_id   INTEGER NOT NULL,
      amount    INTEGER DEFAULT 1,
      PRIMARY KEY (guild_id, user_id, item_id)
    );

    CREATE TABLE IF NOT EXISTS config (
      guild_id    TEXT PRIMARY KEY,
      welcome_channel TEXT,
      log_channel     TEXT,
      ticket_category TEXT,
      auto_role       TEXT,
      level_channel   TEXT,
      level_roles     TEXT DEFAULT '{}'
    );
  `)
  return db
}

export default db
