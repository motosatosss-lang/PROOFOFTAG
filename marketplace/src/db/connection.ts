import initSqlJs, { type Database as SqlJsDatabase } from 'sql.js';
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * Compatibility wrapper around sql.js that exposes a better-sqlite3-like API.
 * This allows all model code to use the familiar .prepare().get()/.all()/.run() pattern.
 */
export class Database {
  private _db: SqlJsDatabase;
  private _path: string;

  constructor(db: SqlJsDatabase, path: string) {
    this._db = db;
    this._path = path;
  }

  prepare(sql: string): Statement {
    return new Statement(this._db, sql);
  }

  exec(sql: string): void {
    this._db.run(sql);
  }

  pragma(p: string): void {
    try {
      this._db.run(`PRAGMA ${p}`);
    } catch {
      // Some pragmas may not be supported in sql.js
    }
  }

  transaction<T>(fn: () => T): () => T {
    return () => {
      this._db.run('BEGIN TRANSACTION');
      try {
        const result = fn();
        this._db.run('COMMIT');
        return result;
      } catch (e) {
        this._db.run('ROLLBACK');
        throw e;
      }
    };
  }

  close(): void {
    if (this._path && this._path !== ':memory:') {
      const data = this._db.export();
      writeFileSync(this._path, Buffer.from(data));
    }
    this._db.close();
  }

  /** Save current state to disk (for file-backed databases) */
  save(): void {
    if (this._path && this._path !== ':memory:') {
      const data = this._db.export();
      writeFileSync(this._path, Buffer.from(data));
    }
  }
}

class Statement {
  private _db: SqlJsDatabase;
  private _sql: string;

  constructor(db: SqlJsDatabase, sql: string) {
    this._db = db;
    this._sql = sql;
  }

  /** Get a single row (like better-sqlite3 .get()) */
  get(...params: any[]): any {
    const flatParams = params.length === 1 && Array.isArray(params[0]) ? params[0] : params;
    const stmt = this._db.prepare(this._sql);
    try {
      stmt.bind(flatParams.length > 0 ? flatParams : undefined);
      if (stmt.step()) {
        return stmt.getAsObject();
      }
      return undefined;
    } finally {
      stmt.free();
    }
  }

  /** Get all rows (like better-sqlite3 .all()) */
  all(...params: any[]): any[] {
    const flatParams = params.length === 1 && Array.isArray(params[0]) ? params[0] : params;
    const results: any[] = [];
    const stmt = this._db.prepare(this._sql);
    try {
      stmt.bind(flatParams.length > 0 ? flatParams : undefined);
      while (stmt.step()) {
        results.push(stmt.getAsObject());
      }
    } finally {
      stmt.free();
    }
    return results;
  }

  /** Execute a mutation (like better-sqlite3 .run()) */
  run(...params: any[]): { changes: number } {
    const flatParams = params.length === 1 && Array.isArray(params[0]) ? params[0] : params;
    this._db.run(this._sql, flatParams.length > 0 ? flatParams : undefined);
    const changes = this._db.getRowsModified();
    return { changes };
  }
}

// ── Singleton + factory ──────────────────────────────────────

let sqlJs: Awaited<ReturnType<typeof initSqlJs>> | null = null;
let db: Database | null = null;

async function getSqlJs() {
  if (!sqlJs) {
    sqlJs = await initSqlJs();
  }
  return sqlJs;
}

export async function initDb(dbPath: string): Promise<Database> {
  const SQL = await getSqlJs();

  let sqlDb: SqlJsDatabase;
  if (dbPath === ':memory:') {
    sqlDb = new SQL.Database();
  } else if (existsSync(dbPath)) {
    const buffer = readFileSync(dbPath);
    sqlDb = new SQL.Database(buffer);
  } else {
    sqlDb = new SQL.Database();
  }

  const database = new Database(sqlDb, dbPath);
  database.pragma('foreign_keys = ON');
  runMigrations(database);

  db = database;
  return database;
}

export async function createMemoryDb(): Promise<Database> {
  const SQL = await getSqlJs();
  const sqlDb = new SQL.Database();
  const database = new Database(sqlDb, ':memory:');
  database.pragma('foreign_keys = ON');
  runMigrations(database);
  return database;
}

export function runMigrations(database: Database): void {
  database.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      name TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const migrationsDir = resolve(__dirname, 'migrations');
  let files: string[];
  try {
    files = readdirSync(migrationsDir)
      .filter(f => f.endsWith('.sql'))
      .sort();
  } catch {
    files = [];
  }

  const applied = new Set(
    database
      .prepare('SELECT name FROM _migrations')
      .all()
      .map((r: any) => r.name as string)
  );

  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = readFileSync(resolve(migrationsDir, file), 'utf-8');
    database.exec(sql);
    database.prepare('INSERT OR IGNORE INTO _migrations (name) VALUES (?)').run(file);
  }
}

export function closeDb(): void {
  if (db) {
    db.close();
    db = null;
  }
}

export function resetDb(): void {
  db = null;
}
