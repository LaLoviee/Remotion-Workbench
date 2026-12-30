/**
 * GET -> konfigurasi publik untuk frontend, diambil dari environment variables server.
 * Hanya URL dan kunci publik (anon/publishable) yang dikirim; keamanan data dijaga oleh RLS.
 */
export function GET(): Response {
  const env = process.env;
  const url = env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key =
    env.SUPABASE_ANON_KEY ||
    env.SUPABASE_PUBLISHABLE_KEY ||
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    '';
  return new Response(
    JSON.stringify({ supabase: url && key ? { url, key } : null }),
    { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=60' } }
  );
}
