import { TECHNIQUES } from '@/lib/constants'
import type { ParsedInput } from './parseRoutineFile'

const SYSTEM_PROMPT = `Você é um especialista em musculação. Extraia a ficha de treino do conteúdo fornecido e retorne APENAS um objeto JSON válido (sem markdown, sem explicações) no idioma português seguindo exatamente esta estrutura:
{
  "routineName": "string (nome curto para o pacote de treinos; se não houver, crie um como 'Ficha Importada')",
  "workouts": [
    {
      "name": "string (ex: 'Treino A - Costas')",
      "targetDays": [1, 4],
      "exercises": [
        {
          "name": "string (nome limpo do exercício em português)",
          "sets": "string (apenas o número de séries, ex: '4'; padrão '3')",
          "reps": "string (ex: '10-12', '15'; padrão '10-12')",
          "technique": "string (DEVE ser exatamente uma destas: ${TECHNIQUES.join(', ')}; use 'Padrão' se não houver)",
          "notes": "string (observações extras, cadência, isometria ou descanso; '' se não houver)"
        }
      ]
    }
  ]
}
Regras importantes:
- COMPLETUDE (CRÍTICO): Extraia ABSOLUTAMENTE TODOS os treinos e TODOS os exercícios de todas as páginas, do início ao fim. Nunca resuma nem omita o último treino.
- ERRO DE DIGITAÇÃO NA LETRA DO TREINO: Se uma letra de treino se repetir DEPOIS de outros treinos (ex: A, B, C, D e depois aparecer "Treino B" novamente com exercícios de outro grupamento muscular), isso é um erro de digitação da ficha. NUNCA junte com o treino anterior; crie um novo treino separado com a próxima letra correta da sequência (ex: "Treino E").
- QUEBRA DE PÁGINA REAL: Só unifique exercícios se for claramente a continuação imediata do treino logo acima (mesma tabela cortada no meio da página ou escrito "continuação" / "parte 2").
- targetDays: array de inteiros dos dias da semana se estiver explícito (0=Domingo, 1=Segunda, 2=Terça, 3=Quarta, 4=Quinta, 5=Sexta, 6=Sábado). Se não houver dias definidos, retorne [].`

export class GroqApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export async function parseRoutineWithGroq({
  text,
  imageBase64Url,
}: ParsedInput): Promise<any> {
  if (!process.env.GROQ_API_KEY) {
    throw new GroqApiError('Chave da Groq (GROQ_API_KEY) não configurada no servidor.', 500)
  }

  const model = imageBase64Url ? 'qwen/qwen3.8-27b' : 'openai/gpt-oss-120b'

  const userContent: any = imageBase64Url
    ? [
        {
          type: 'text',
          text: text
            ? `Extraia a ficha de treino desta imagem considerando também estas observações:\n${text}`
            : 'Extraia toda a ficha de treino desta imagem no formato JSON solicitado.',
        },
        {
          type: 'image_url',
          image_url: { url: imageBase64Url },
        },
      ]
    : `Extraia a ficha de treino do texto abaixo no formato JSON solicitado:\n\n${text}`

  const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      temperature: 0.1,
      max_tokens: 8192,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userContent },
      ],
    }),
    signal: AbortSignal.timeout(15000),
  })

  if (!groqResponse.ok) {
    const errData = await groqResponse.json().catch(() => ({}))
    const status = groqResponse.status

    if (status === 429) {
      throw new GroqApiError(
        'Muitas fichas foram lidas em pouco tempo. Aguarde alguns segundos e tente novamente.',
        429
      )
    }
    if (status === 503 || status === 502) {
      throw new GroqApiError(
        'A IA está com alta demanda no momento. Tente novamente em instantes.',
        503
      )
    }

    console.error('Erro Groq:', status, errData)
    throw new GroqApiError(
      'Não foi possível ler a ficha agora. Verifique o arquivo ou tente novamente.',
      500
    )
  }

  const groqData = await groqResponse.json()
  const rawContent = groqData.choices?.[0]?.message?.content || '{}'
  return JSON.parse(rawContent)
}