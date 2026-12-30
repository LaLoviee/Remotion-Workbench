import * as esbuild from 'esbuild';

/** POST { code } -> compile TSX ke JavaScript. Ringan, hanya beberapa milidetik per permintaan. */
const MAX_CODE_BYTES = 1_000_000;

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

const fail = (message: string, status = 400): Response =>
  json({ ok: false, error: { message, line: null, column: null, lineText: null } }, status);

export async function POST(request: Request): Promise<Response> {
  let code = '';
  try {
    const body = (await request.json()) as { code?: unknown };
    code = typeof body?.code === 'string' ? body.code : '';
  } catch {
    return fail('Permintaan harus berupa JSON { code }.');
  }
  if (!code.trim()) return fail('Editor masih kosong. Tempel komponen Remotion TSX dulu.');
  if (code.length > MAX_CODE_BYTES) return fail('Code terlalu besar. Maksimal 1 MB.', 413);

  const start = performance.now();
  try {
    const result = await esbuild.transform(code, {
      loader: 'tsx',
      format: 'cjs',
      jsx: 'automatic',
      target: 'es2022',
      sourcefile: 'Composition.tsx',
    });
    return json({
      ok: true,
      js: result.code,
      durationMs: Math.max(1, Math.round(performance.now() - start)),
    });
  } catch (err: unknown) {
    const first = (err as Partial<esbuild.TransformFailure>)?.errors?.[0];
    if (!first) return fail(err instanceof Error ? err.message : String(err), 500);
    return json(
      {
        ok: false,
        error: {
          message: first.text,
          line: first.location?.line ?? null,
          column: first.location ? first.location.column + 1 : null,
          lineText: first.location?.lineText ?? null,
        },
      },
      400
    );
  }
}
