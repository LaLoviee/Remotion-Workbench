export function GET(): Response {
  return new Response(JSON.stringify({ ok: true, status: 'ready' }), {
    headers: { 'Content-Type': 'application/json' },
  });
}
