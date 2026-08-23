import { dirname } from 'node:path'
import { LearningDatabase } from '../src/main/database'
import { ImportService } from '../src/main/importer'

const [, , databasePath, coursePath] = process.argv
if (!databasePath || !coursePath) {
  throw new Error('Usage: vite-node work/import-english-course-v2.ts <database-path> <course-path>')
}

const courseId = 'course-english-speaking-activation-v2'
const database = new LearningDatabase(databasePath)

try {
  const existing = database.getExistingIdentity('plan', courseId)
  if (existing) {
    console.log(JSON.stringify({ status: 'already_imported', course: existing }, null, 2))
  } else {
    const importer = new ImportService(database, dirname(databasePath))
    const preview = importer.previewFile(coursePath)
    const errors = preview.issues.filter((issue) => issue.severity === 'error')
    if (!preview.valid || errors.length > 0) {
      throw new Error(`Course import preview failed: ${JSON.stringify(errors)}`)
    }
    const overview = database.confirmImport(preview.importRunId)
    console.log(JSON.stringify({
      status: 'imported',
      importRunId: preview.importRunId,
      sourceHash: preview.sourceHash,
      summary: preview.guidedCourseSummary,
      issues: preview.issues,
      overview
    }, null, 2))
  }
} finally {
  database.close()
}
