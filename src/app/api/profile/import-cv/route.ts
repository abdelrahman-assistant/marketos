import { inflateRawSync } from 'zlib'
import { getCurrentUser } from '@/lib/auth'

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return Response.json({ error: 'Unattributed' }, { status: 401 })

    const formData = await request.formData()
    const file = formData.get('cv')

    if (!file || !(file instanceof File)) {
      return Response.json({ error: 'لم يتم رفع ملف' }, { status: 400 })
    }
    if (!file.name.endsWith('.docx')) {
      return Response.json({ error: 'يجب رفع ملف Word (.docx) فقط' }, { status: 400 })
    }
    if (file.size > 10 * 1024 * 1024) {
      return Response.json({ error: 'حجم الملف أكبر من 10MB' }, { status: 400 })
    }

    const arrayBuffer = await file.arrayBuffer()
    const xmlContent = extractDocxXml(Buffer.from(arrayBuffer))

    // Strip all XML tags, decode entities, normalize whitespace
    const text = xmlContent
      .replace(/<w:br[^>]*\/>/g, '\n') // line breaks
      .replace(/<w:p[ >][^>]*>/g, '\n') // paragraphs
      .replace(/<[^>]+>/g, '') // all other tags
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#x27;/g, "'")
      .replace(/[ \t]+/g, ' ') // collapse spaces
      .replace(/\n{3,}/g, '\n\n') // max 2 blank lines
      .trim()

    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)

    // Email
    const emailMatch = text.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i)
    const email = emailMatch ? emailMatch[0] : null

    // Phone — international or local formats
    const phoneMatch = text.match(/(\+?\d[\d\s\-().]{7,}\d)/)
    const phone = phoneMatch ? phoneMatch[1].trim() : null

    // LinkedIn
    const linkedinMatch = text.match(/linkedin\.com\/in\/([\w-]+)/i)
    const linkedin = linkedinMatch ? `https://linkedin.com/in/${linkedinMatch[1]}` : null

    // Instagram
    const instagramMatch = text.match(/instagram\.com\/([\w.]+)/i) || text.match(/@([\w.]+).*instagram/i)
    const instagram = instagramMatch ? `https://instagram.com/${instagramMatch[1]}` : null

    // Skills section — look for heading containing skill-related keywords
    const skillsHeadings = [
      'skills',
      'مهارات',
      'skill',
      'القدرات',
      'الكفاءات',
      'competencies',
      'expertise',
      'technologies',
    ]
    let skills: string[] = []
    const lowerLines = lines.map((l) => l.toLowerCase())
    const skillsIdx = lowerLines.findIndex((l) => skillsHeadings.some((h) => l.includes(h)))
    if (skillsIdx !== -1) {
      // Collect lines after the heading until next section heading
      // A section heading = short line (< 40 chars) with no punctuation at end
      const sectionHeadingRe = /^[A-Za-zأ-ي\s]{2,35}:?\s*$/
      const skillLines: string[] = []
      for (let i = skillsIdx + 1; i < lines.length; i++) {
        const line = lines[i]
        // Stop at next section heading
        if (sectionHeadingRe.test(line) && skillsHeadings.every((h) => !line.toLowerCase().includes(h))) break
        // Split by common delimiters
        const parts = line.split(/[,،|•·\-\/]/).map((s) => s.trim()).filter((s) => s.length > 1)
        skillLines.push(...parts)
        if (skillLines.length > 30) break // safety cap
      }
      skills = [...new Set(skillLines)].slice(0, 30)
    }

    // Build contactLinks array
    const contactLinks: Array<{ label: string; url: string }> = []
    if (email) contactLinks.push({ label: 'email', url: `mailto:${email}` })
    if (phone) contactLinks.push({ label: 'whatsapp', url: `https://wa.me/${phone.replace(/\D/g, '')}` })
    if (linkedin) contactLinks.push({ label: 'linkedin', url: linkedin })
    if (instagram) contactLinks.push({ label: 'instagram', url: instagram })

    return Response.json({
      extracted: {
        skills, // string[]
        contactLinks, // { label, url }[]
      },
      fullText: text, // full readable CV text for manual copy-paste
      confidence: {
        email: !!email,
        phone: !!phone,
        linkedin: !!linkedin,
        instagram: !!instagram,
        skills: skills.length > 0,
      },
    })
  } catch (err) {
    console.error('[import-cv]', err)
    return Response.json({ error: 'فشل تحليل الـ CV، حاول مرة أخرى' }, { status: 500 })
  }
}

// Zero-dependency .docx text extraction.
// A .docx is a zip file; the document text lives in word/document.xml.
function extractDocxXml(buffer: Buffer): string {
  const TARGET = Buffer.from('word/document.xml')
  for (let i = 0; i + 30 <= buffer.length; i++) {
    if (buffer[i] !== 0x50 || buffer[i + 1] !== 0x4b || buffer[i + 2] !== 0x03 || buffer[i + 3] !== 0x04) continue
    const method = buffer.readUInt16LE(i + 8) // 0 = stored, 8 = deflate
    const compSize = buffer.readUInt32LE(i + 18)
    const nameLen = buffer.readUInt16LE(i + 26)
    const extraLen = buffer.readUInt16LE(i + 28)
    const nameStart = i + 30
    if (nameStart + nameLen > buffer.length) continue
    const name = buffer.subarray(nameStart, nameStart + nameLen)
    if (!name.equals(TARGET)) continue
    const dataStart = nameStart + nameLen + extraLen
    const regionEnd =
      compSize > 0 ? Math.min(buffer.length, dataStart + compSize) : nextHeaderOffset(buffer, dataStart)
    const data = buffer.subarray(dataStart, regionEnd)
    return method === 0 ? data.toString('utf8') : inflateRawSync(data).toString('utf8')
  }
  throw new Error('word/document.xml not found in .docx')
}

function nextHeaderOffset(buffer: Buffer, from: number): number {
  for (let i = from; i + 4 <= buffer.length; i++) {
    if (
      buffer[i] === 0x50 &&
      buffer[i + 1] === 0x4b &&
      (buffer[i + 2] === 0x03 || buffer[i + 2] === 0x01 || buffer[i + 2] === 0x05) &&
      buffer[i + 3] === 0x04
    ) {
      return i
    }
  }
  return buffer.length
}