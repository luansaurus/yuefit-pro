import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getAiImportAccess } from '@/lib/data/entitlements';
import { extractRoutineInput, RoutineFileError } from '@/lib/ai/parseRoutineFile';
import { parseRoutineWithGroq, GroqApiError } from '@/lib/ai/groqRoutineParser';
import { sanitizeParsedRoutine } from '@/lib/ai/sanitizeRoutine';

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: 'Você precisa estar logado para importar uma ficha.' },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const gymId =
      (formData.get('gymId') as string | null)?.trim() ||
      request.headers.get('x-gym-id')?.trim() ||
      '';

    if (!gymId) {
      return NextResponse.json(
        { error: 'ai_module_not_enabled' },
        { status: 403 }
      );
    }

    const access = await getAiImportAccess(gymId, user.id);
    if (!access.allowed) {
      return NextResponse.json(
        { error: 'ai_module_not_enabled' },
        { status: 403 }
      );
    }

    const rawText = (formData.get('text') as string | null) || '';
    const file = formData.get('file') as File | null;

    const [input, { data: dbExercises }] = await Promise.all([
      extractRoutineInput(rawText, file),
      supabase.from('exercises').select('name').order('name').limit(250),
    ]);

    const knownExercises = (dbExercises || [])
      .map((ex) => ex.name)
      .filter((name): name is string => Boolean(name));

    const parsed = await parseRoutineWithGroq({
      ...input,
      knownExercises,
    });

    const result = sanitizeParsedRoutine(parsed);

    if (result.workouts.length === 0) {
      return NextResponse.json(
        {
          error:
            'Nenhum treino foi identificado nesse material. Tente enviar outro texto ou uma foto mais nítida.',
        },
        { status: 422 }
      );
    }

    return NextResponse.json(result);
  } catch (err: unknown) {
    if (err instanceof RoutineFileError || err instanceof GroqApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }

    if (
      err instanceof Error &&
      (err.name === 'TimeoutError' || err.name === 'AbortError')
    ) {
      return NextResponse.json(
        { error: 'A leitura demorou mais do que o esperado. Tente novamente.' },
        { status: 504 }
      );
    }

    console.error('Erro ao interpretar ficha:', err);
    return NextResponse.json(
      {
        error:
          'Não foi possível interpretar a ficha. Tente novamente em alguns instantes.',
      },
      { status: 500 }
    );
  }
}