export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Endpoint SSE dinonaktifkan agar tidak menahan serverless function hingga timeout 300 detik.
 * Sinkronisasi multi-tab memakai BroadcastChannel + polling ringan `/api/sync/version`.
 */
export async function GET() {
  return new Response(null, {
    status: 204,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
