import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { LearningDatabase } from './database'
import { ImportService, parseMarkdownPlan, validateGuidedCourse } from './importer'

const defaultQueue = [
  'A1-S1', 'A1-S2', 'A1-S3', 'A2-S1', 'A2-S2', 'A2-S3', 'R01', 'A2-S4', 'A3-S1', 'A3-S2',
  'A3-S3', 'R02', 'B1-S1', 'B1-S2', 'B1-S3', 'B2-S1', 'B2-S2', 'B2-S3', 'R03', 'B2-S4',
  'B3-S1', 'B3-S2', 'B3-S3', 'B3-S4', 'R04', 'C1-S1', 'C1-S2', 'C1-S3', 'C1-S4', 'C2-S1',
  'C2-S2', 'C2-S3', 'R05', 'C2-S4', 'C3-S1', 'C3-S2', 'C3-S3', 'C4-S1', 'C4-S2', 'C4-S3',
  'R06', 'C4-S4', 'D1-S1', 'D1-S2', 'D1-S3', 'D1-S4', 'R07', 'D2-S1', 'D2-S2', 'D2-S3',
  'D2-S4', 'D3-S1', 'D3-S2', 'D3-S3', 'R08', 'D3-S4', 'D4-S1', 'R09', 'D4-S2', 'R10'
]

describe('anime character design core V2 course', () => {
  it('parses the complete course and preserves the 30-day default queue', () => {
    const markdown = readFileSync(join(process.cwd(), 'examples', 'anime-character-design-core-v2.md'), 'utf8')
    const result = validateGuidedCourse(parseMarkdownPlan(markdown))

    expect(result.issues.filter((entry) => entry.severity === 'error')).toEqual([])
    expect(result.content?.course.id).toBe('anime-character-design-core-v2')
    expect(result.content?.capabilityGroups).toHaveLength(4)
    expect(result.content?.atomicCapabilities).toHaveLength(14)
    expect(result.content?.learningUnits).toHaveLength(14)
    expect(result.content?.learningSessions).toHaveLength(60)
    expect(result.content?.learningSessions.filter((session) => /^[A-D]\d-S\d$/.test(session.id))).toHaveLength(50)
    expect(result.content?.learningSessions.filter((session) => /^R\d{2}$/.test(session.id))).toHaveLength(10)
    expect(result.content?.learningSessions.reduce((sum, session) => sum + session.durationMinutes, 0)).toBe(1500)
    expect(result.content?.atomicCapabilities.reduce((sum, capability) => sum + capability.weight, 0)).toBe(19)

    const sessionsById = new Map(result.content?.learningSessions.map((session) => [session.id, session]))
    const recognizedQueue: string[] = []
    let currentId: string | undefined = defaultQueue[0]
    while (currentId) {
      expect(recognizedQueue).not.toContain(currentId)
      recognizedQueue.push(currentId)
      currentId = sessionsById.get(currentId)?.nextSessionId
    }
    expect(recognizedQueue).toEqual(defaultQueue)
  })

  it('imports through the real preview/confirm path and materializes the first default day', () => {
    const directory = mkdtempSync(join(tmpdir(), 'anime-character-course-v2-'))
    const database = new LearningDatabase(join(directory, 'app.sqlite'))
    try {
      const importer = new ImportService(database, directory)
      const coursePath = join(process.cwd(), 'examples', 'anime-character-design-core-v2.md')
      const preview = importer.previewFile(coursePath)

      expect(preview).toMatchObject({
        valid: true,
        contentKind: 'capability_guided_course',
        guidedCourseSummary: {
          capabilityGroupCount: 4,
          atomicCapabilityCount: 14,
          learningUnitCount: 14,
          learningSessionCount: 60,
          feedbackDefinitionCount: 14,
          weeklyCycles: 14
        }
      })
      expect(preview.issues.filter((entry) => entry.severity === 'error')).toEqual([])

      database.confirmImport(preview.importRunId)
      const cockpit = database.getCockpit('2026-08-03')
      expect(cockpit.courses).toHaveLength(1)
      expect(cockpit.route.map((item) => item.sessionId)).toEqual(['A1-S1', 'A1-S2'])
    } finally {
      database.close()
      rmSync(directory, { recursive: true, force: true })
    }
  })
})
