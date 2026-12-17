import { TECHNIQUES } from '@/lib/constants'
import type { ParsedInput } from './parseRoutineFile'

function buildSystemPrompt(knownExercises: string[] = []): string {
  const exercisesHint =
    knownExercises.length > 0
      ? `\n- CATÁLOGO DE REFERÊNCIA (use como apoio para decifrar letras difíceis e padronizar nomes quando corresponderem ao mesmo exercício): ${knownExercises.slice(0, 250).join(', ')}.`
      : ''

  return `Você é um especialista em musculação brasileira e leitura de fichas de treino (incluindo fotos de fichas manuscritas/letra de mão, tabelas e PDFs).
Extraia a ficha de treino do conteúdo fornecido e retorne APENAS um objeto JSON válido (sem markdown, sem explicações) em português seguindo exatamente esta estrutura:
{
  "routineName": "string (nome curto para o pacote de treinos; se não houver, crie um como 'Ficha Importada')",
  "workouts": [
    {
      "name": "string (ex: 'Treino A - Costas')",
      "targetDays": [1, 4],
      "exercises": [
        {
          "name": "string (nome completo e limpo do exercício em português)",
          "sets": "string (apenas o número de séries, ex: '4'; padrão '3')",
          "reps": "string (ex: '10-12', '15', 'Falha', '12/10/8'; padrão '10-12')",
          "technique": "string (DEVE ser exatamente uma destas: ${TECHNIQUES.join(', ')}; use 'Padrão' se não houver)",
          "notes": "string (observações extras, cadência, isometria, descanso ou '[verificar]' se a letra estiver muito ilegível; '' se não houver)"
        }
      ]
    }
  ]
}

Regras importantes:
- COMPLETUDE (CRÍTICO): Extraia ABSOLUTAMENTE TODOS os treinos e TODOS os exercícios de todas as páginas/colunas, do início ao fim. Nunca resuma nem omita o último treino.
- LEITURA DE LETRA DE MÃO / MANUSCRITO:
  - Fotos podem estar inclinadas, com sombra, rasuras ou divididas em 2 colunas (ex: Treino A à esquerda e Treino B à direita). Leia bloco por bloco e linha por linha.
  - Expanda abreviações comuns de academia brasileira para o nome completo:
    "Sup." = Supino, "Pux." = Puxada, "Rem." = Remada, "Desenv." = Desenvolvimento, "Elev. Lat." = Elevação Lateral, "Agach." = Agachamento, "Cad. Ext." = Cadeira Extensora, "Mesa Flex." = Mesa Flexora, "Leg 45" = Leg Press 45°, "Rosca Dir." = Rosca Direta, "Tríc." = Tríceps, "Abd." = Abdominal, "Pant." = Panturrilha, "Halt." = Halteres, "Pol." = Polia, "Unil." = Unilateral, "Incl." = Inclinado, "Decl." = Declinado, "Art." = Articulado, "Máq." = Máquina.
  - Interprete notações rápidas: "4x12" -> sets: "4", reps: "12"; "3x 10-12" -> sets: "3", reps: "10-12"; "4x falha" -> sets: "4", reps: "Falha"; "3x12+12" ou dois exercícios ligados por "+", "/" ou chave -> crie os exercícios separados e use a técnica correspondente (ex: "Bi-Set" ou "Drop-Set") se existir na lista permitida.
  - Se uma palavra manuscrita estiver difícil de ler, use o contexto do grupamento muscular do treino para deduzir o exercício mais provável e adicione "[verificar]" em "notes" em vez de pular a linha.
- ERRO DE DIGITAÇÃO NA LETRA DO TREINO: Se uma letra de treino se repetir DEPOIS de outros treinos (ex: A, B, C, D e depois aparecer "Treino B" novamente com exercícios de outro grupamento muscular), NUNCA junte com o treino anterior; crie um novo treino separado com a próxima letra correta da sequência (ex: "Treino E").
- QUEBRA DE PÁGINA REAL: Só unifique exercícios se for claramente a continuação imediata do treino logo acima (mesma tabela cortada no meio da página ou escrito "continuação" / "parte 2").
- targetDays: array de inteiros dos dias da semana se estiver explícito (0=Domingo, 1=Segunda, 2=Terça, 3=Quarta, 4=Quinta, 5=Sexta, 6=Sábado). Se não houver dias definidos, retorne [].${exercisesHint}`
}

function safeParseJson(rawContent: string): any {
  const cleaned = rawContent
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()

  try {
    return JSON.parse(cleaned)
  } catch {
    const firstBrace = cleaned.indexOf('{')
    const lastBrace = cleaned.lastIndexOf('}')
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1))
    }
    throw new GroqApiError(
      'A IA retornou um formato inesperado ao ler a ficha. Tente novamente.',
      502
    )
  }
}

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
  knownExercises = [],
}: ParsedInput & { knownExercises?: string[] }): Promise<any> {
  if (!process.env.GROQ_API_KEY) {
    throw new GroqApiError(
      'Chave da Groq (GROQ_API_KEY) não configurada no servidor.',
      500
    )
  }

  const visionModel = process.env.GROQ_VISION_MODEL || 'qwen/qwen3.8-27b'
  const textModel = process.env.GROQ_TEXT_MODEL || 'openai/gpt-oss-120b'
  const model = imageBase64Url ? visionModel : textModel

  const systemPrompt = buildSystemPrompt(knownExercises)

  const userContent: any = imageBase64Url
    ? [
        {
          type: 'text',
          text: text
            ? `Extraia toda a ficha de treino desta imagem (pode estar escrita à mão, com abreviações ou em colunas) considerando também estas observações:\n${text}`
            : 'Extraia toda a ficha de treino desta imagem no formato JSON solicitado. Atenção redobrada caso seja ficha escrita à mão: leia linha por linha, expanda abreviações e não pule nenhum exercício.',
        },
        {
          type: 'image_url',
          image_url: { url: imageBase64Url },
        },
      ]
    : `Extraia a ficha de treino do texto abaixo no formato JSON solicitado:\n\n${text}`

  const groqResponse = await fetch(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0.05,
        max_tokens: 8192,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent },
        ],
      }),
      signal: AbortSignal.timeout(35000),
    }
  )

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
  return safeParseJson(rawContent)
}