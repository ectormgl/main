import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'

const dbDir = path.join(process.cwd(), 'data')
fs.mkdirSync(dbDir, { recursive: true })

const db = new Database(path.join(dbDir, 'tenants.db'))

db.exec(`
  CREATE TABLE IF NOT EXISTS tenants (
    account_id TEXT PRIMARY KEY,
    api_token  TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`)

export function getTenant(accountId: string): { api_token: string } | null {
    return db
        .prepare('SELECT api_token FROM tenants WHERE account_id = ?')
        .get(accountId) as { api_token: string } | null
}

export function upsertTenant(accountId: string, apiToken: string): void {
    db.prepare(`
    INSERT INTO tenants (account_id, api_token) VALUES (?, ?)
    ON CONFLICT(account_id) DO UPDATE
      SET api_token = excluded.api_token,
          updated_at = CURRENT_TIMESTAMP
  `).run(accountId, apiToken)
}

export function deleteTenant(accountId: string): void {
    db.prepare('DELETE FROM tenants WHERE account_id = ?').run(accountId)
}
