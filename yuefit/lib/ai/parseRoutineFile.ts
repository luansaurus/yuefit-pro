import { extractText } from 'unpdf'

export const MAX_FILE_SIZE_MB = 10

export type ParsedInput = {
  text: string
  imageBase64Url: string | null
}

export class RoutineFileError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export async function extractRoutineInput(
  rawText: string,
  file: File | null
): Promise<ParsedInput> {
  let text = rawText.trim()

  if (!text && !file) {
    throw new RoutineFileError('Envie um texto, imagem ou PDF da ficha.', 400)
  }

  if (file && file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
    throw new RoutineFileError(
      `O arquivo é muito grande. Envie uma imagem ou PDF de até ${MAX_FILE_SIZE_MB}MB.`,
      400
    )
  }

  let imageBase64Url: string | null = null

  if (file && file.size > 0) {
    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')

    const arrayBuffer = await file.arrayBuffer()

    if (isPdf) {
      const { text: pdfPages } = await extractText(new Uint8Array(arrayBuffer), {
        mergePages: false,
      })

      const pdfText = Array.isArray(pdfPages)
        ? pdfPages.map((p, i) => `--- PÁGINA ${i + 1} ---\n${p}`).join('\n\n')
        : String(pdfPages || '')

      if (!pdfText || pdfText.trim().length < 15) {
        throw new RoutineFileError(
          'Este PDF parece ser uma imagem escaneada (sem texto selecionável). Tire um print da ficha e envie como imagem.',
          422
        )
      }

      text = text ? `${text}\n\n${pdfText}` : pdfText
    } else {
      const base64 = Buffer.from(arrayBuffer).toString('base64')
      imageBase64Url = `data:${file.type || 'image/jpeg'};base64,${base64}`
    }
  }

  return { text, imageBase64Url }
}