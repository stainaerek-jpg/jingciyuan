import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { backup, DatabaseSync } from 'node:sqlite'
import { VosDatabase } from '../src/main/vos-database'

const sourcePath = process.env.VOS_QA_SOURCE_DB
if (!sourcePath) throw new Error('VOS_QA_SOURCE_DB is required')

const root = await mkdtemp(join(tmpdir(), 'ygl-vos-v11-migration-'))
const copyPath = join(root, 'production-copy.sqlite')

try {
  const source = new DatabaseSync(sourcePath, { readOnly: true, timeout: 5000 })
  await backup(source, copyPath)
  source.close()

  const migrated = new VosDatabase(copyPath)
  migrated.close()

  const db = new DatabaseSync(copyPath, { readOnly: true, timeout: 5000 })
  const integrity = String((db.prepare('PRAGMA integrity_check').get() as { integrity_check: string }).integrity_check)
  const columns = (table: string) => (db.prepare(`PRAGMA table_info(${table})`).all() as unknown as Array<{ name: string }>).map((item) => item.name)
  const count = (table: string) => Number((db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get() as { count: number }).count)
  const result = {
    integrity,
    tables: {
      archives: count('vos_archives'),
      assets: count('vos_assets'),
      templates: count('vos_templates'),
      photography: count('vos_photography_templates'),
      standards: count('vos_brand_standard_versions')
    },
    requiredColumns: {
      templates: ['last_change_note'].every((name) => columns('vos_templates').includes(name)),
      photography: ['correct_example_asset_ids_json', 'incorrect_example_asset_ids_json', 'version', 'last_change_note'].every((name) => columns('vos_photography_templates').includes(name)),
      standards: ['object_id', 'application_examples_json', 'status'].every((name) => columns('vos_brand_standard_versions').includes(name))
    },
    invalidStatuses: Number((db.prepare("SELECT COUNT(*) AS count FROM vos_assets WHERE status NOT IN ('active','archive')").get() as { count: number }).count)
  }
  db.close()
  if (integrity !== 'ok' || Object.values(result.requiredColumns).some((value) => !value) || result.invalidStatuses !== 0) throw new Error(JSON.stringify(result))
  process.stdout.write(JSON.stringify(result, null, 2))
} finally {
  await rm(root, { recursive: true, force: true })
}
