import {
  AlignmentType, Document, Footer, Header, HeadingLevel, LevelFormat, Packer, PageNumber, Paragraph,
  ShadingType, TextRun, type ParagraphChild
} from 'docx'

export interface BrandOsDocxInput {
  title: string
  content: string
  classification: string
  version: number
  sourceLabel?: string
}

const FONT = { ascii: 'Calibri', hAnsi: 'Calibri', eastAsia: 'Microsoft YaHei', cs: 'Calibri' }
const BLUE = '2E74B5'
const DARK_BLUE = '1F4D78'
const MUTED = '666666'

function richRuns(value: string): ParagraphChild[] {
  const clean = value.replace(/\*\*/g, '')
  const colon = clean.search(/[：:]/)
  if (colon > 0 && colon < 30) {
    return [
      new TextRun({ text: clean.slice(0, colon + 1), bold: true, font: FONT }),
      new TextRun({ text: clean.slice(colon + 1), font: FONT })
    ]
  }
  return [new TextRun({ text: clean, font: FONT })]
}

function bodyParagraph(lines: string[]): Paragraph {
  const children: ParagraphChild[] = []
  for (const [index, line] of lines.entries()) {
    if (index > 0) children.push(new TextRun({ break: 1 }))
    children.push(...richRuns(line))
  }
  return new Paragraph({ children, style: 'Normal' })
}

function markdownParagraphs(content: string): Paragraph[] {
  const result: Paragraph[] = []
  const pending: string[] = []
  const flush = (): void => {
    if (!pending.length) return
    result.push(bodyParagraph(pending.splice(0)))
  }
  const lines = content.replace(/\r\n/g, '\n').split('\n')
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trimEnd()
    if (!line.trim()) { flush(); continue }
    if (index === 0 && /^#\s+/.test(line)) continue
    const heading = line.match(/^(#{2,4})\s+(.+)$/)
    if (heading) {
      flush()
      const level = heading[1].length === 2 ? HeadingLevel.HEADING_1 : heading[1].length === 3 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3
      result.push(new Paragraph({ text: heading[2], heading: level }))
      continue
    }
    if (line.startsWith('>')) {
      flush()
      result.push(new Paragraph({
        children: richRuns(line.replace(/^>\s?/, '')),
        indent: { left: 360, right: 240 }, spacing: { before: 80, after: 80 },
        shading: { type: ShadingType.CLEAR, fill: 'F2F4F7', color: 'auto' }
      }))
      continue
    }
    const bullet = line.match(/^[-*]\s+(.+)$/)
    if (bullet) {
      flush()
      result.push(new Paragraph({ children: richRuns(bullet[1]), numbering: { reference: 'brand-bullets', level: 0 } }))
      continue
    }
    const numbered = line.match(/^\d+[.)、]\s*(.+)$/)
    if (numbered) {
      flush()
      result.push(new Paragraph({ children: richRuns(numbered[1]), numbering: { reference: 'brand-numbers', level: 0 } }))
      continue
    }
    pending.push(line)
  }
  flush()
  return result
}

export async function buildBrandOsDocx(input: BrandOsDocxInput): Promise<Buffer> {
  const title = new Paragraph({
    children: [new TextRun({ text: input.title, bold: true, size: 46, color: '111111', font: FONT })],
    spacing: { before: 240, after: 80 }, keepNext: true
  })
  const subtitle = new Paragraph({
    children: [new TextRun({ text: `${input.classification} · V${input.version}`, size: 22, color: MUTED, font: FONT })],
    spacing: { after: 240 }, keepNext: true
  })
  const header = new Header({ children: [new Paragraph({
    children: [new TextRun({ text: `余光里 BRAND OS · ${input.classification}`, bold: true, size: 18, color: MUTED, font: FONT })],
    alignment: AlignmentType.RIGHT, spacing: { after: 0 }
  })] })
  const footerChildren: ParagraphChild[] = []
  if (input.sourceLabel) footerChildren.push(new TextRun({ text: `${input.sourceLabel} · `, size: 16, color: MUTED, font: FONT }))
  footerChildren.push(new TextRun({ children: ['Page ', PageNumber.CURRENT, ' / ', PageNumber.TOTAL_PAGES], size: 16, color: MUTED, font: FONT }))
  const footer = new Footer({ children: [new Paragraph({ children: footerChildren, alignment: AlignmentType.CENTER })] })
  const document = new Document({
    title: input.title,
    subject: input.classification,
    creator: '余光里 Brand OS',
    description: '由 Brand OS Information Output Layer 生成的版本化派生文件。',
    styles: {
      default: {
        document: {
          run: { font: FONT, size: 22, color: '222222' },
          paragraph: { spacing: { before: 0, after: 120, line: 264 } }
        },
        heading1: {
          run: { font: FONT, size: 32, bold: true, color: BLUE },
          paragraph: { spacing: { before: 320, after: 160 }, keepNext: true, outlineLevel: 0 }
        },
        heading2: {
          run: { font: FONT, size: 26, bold: true, color: BLUE },
          paragraph: { spacing: { before: 240, after: 120 }, keepNext: true, outlineLevel: 1 }
        },
        heading3: {
          run: { font: FONT, size: 24, bold: true, color: DARK_BLUE },
          paragraph: { spacing: { before: 160, after: 80 }, keepNext: true, outlineLevel: 2 }
        }
      }
    },
    numbering: {
      config: [
        { reference: 'brand-bullets', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { run: { font: FONT }, paragraph: { indent: { left: 720, hanging: 360 }, spacing: { after: 160, line: 280 } } } }] },
        { reference: 'brand-numbers', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { run: { font: FONT }, paragraph: { indent: { left: 720, hanging: 360 }, spacing: { after: 160, line: 280 } } } }] }
      ]
    },
    sections: [{
      properties: {
        page: {
          size: { width: 12240, height: 15840 },
          margin: { top: 1440, right: 1440, bottom: 1440, left: 1440, header: 720, footer: 720 }
        }
      },
      headers: { default: header },
      footers: { default: footer },
      children: [title, subtitle, ...markdownParagraphs(input.content)]
    }]
  })
  return Packer.toBuffer(document)
}
