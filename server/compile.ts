import * as esbuild from 'esbuild';

export interface CompileError {
  message: string;
  line: number | null;
  column: number | null;
  lineText: string | null;
}

export type CompileResult =
  | {
      ok: true;
      js: string;
      durationMs: number;
    }
  | {
      ok: false;
      error: CompileError;
    };

export async function compileTsx(code: string): Promise<CompileResult> {
  const start = performance.now();
  try {
    const result = await esbuild.transform(code, {
      loader: 'tsx',
      format: 'cjs',
      jsx: 'automatic',
      target: 'es2022',
      sourcefile: 'Composition.tsx',
    });

    return {
      ok: true,
      js: result.code,
      durationMs: Math.max(1, Math.round(performance.now() - start)),
    };
  } catch (err: unknown) {
    const failure = err as {
      errors?: Array<{
        text?: string;
        location?: {
          line?: number;
          column?: number;
          lineText?: string;
        } | null;
      }>;
      message?: string;
    };

    const first = failure?.errors?.[0];
    if (first) {
      return {
        ok: false,
        error: {
          message: first.text ?? failure.message ?? 'Unknown TSX syntax error',
          line: first.location?.line ?? null,
          column: first.location?.column !== undefined ? first.location.column + 1 : null,
          lineText: first.location?.lineText ?? null,
        },
      };
    }

    return {
      ok: false,
      error: {
        message: err instanceof Error ? err.message : String(err),
        line: null,
        column: null,
        lineText: null,
      },
    };
  }
}
