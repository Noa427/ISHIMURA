// src/lib/migrate-localstorage.ts
// One-time migration of localStorage data → SQLite.
//
// Strategy:
//   1. Copy the entire `ishimura_v2_data` JSON blob into `app_data` row 1.
//   2. Store all other localStorage keys as preferences (prefixed `ls_`).
//   3. Set a `ls_migration_done` flag so we never run again.

import { database } from './db'

export async function migrateFromLocalStorage(): Promise<void> {
  const migrated = await database.getPreference('ls_migration_done')
  if (migrated === 'true') return

  const keysToMigrate = Object.keys(localStorage)

  for (const key of keysToMigrate) {
    const value = localStorage.getItem(key)
    if (value === null) continue

    if (key === 'ishimura_v2_data') {
      // Store the primary data blob in the dedicated table
      await database.saveAppData(value)
    }

    // Also store everything as a generic preference for safety
    await database.savePreference(`ls_${key}`, value)
  }

  await database.savePreference('ls_migration_done', 'true')
  console.log(
    `[ISHIMURA] Migration localStorage → SQLite: ${keysToMigrate.length} key(s) migrated`,
  )
}
