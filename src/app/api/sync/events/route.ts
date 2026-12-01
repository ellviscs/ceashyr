import { requireSession } from "@/server/auth/session";
import { getDb } from "@/server/db/client";
import { unauthorizedJson } from "@/server/http";
import {
  getCurrentSyncState,
  subscribeSyncEvents,
} from "@/server/sync-bus";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  const db = await getDb();
  const initialState = await getCurrentSyncState(db);
  const encoder = new TextEncoder();

  let cleanupFn: (() => void) | null = null;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let cleaned = false;

      const sendChunk = (chunk: string) => {
        if (cleaned) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          cleanup();
        }
      };

      const unsubscribe = subscribeSyncEvents((payload) => {
        sendChunk(`event: sync\ndata: ${JSON.stringify(payload)}\n\n`);
      });

      const keepalive = setInterval(() => {
        sendChunk(": keepalive\n\n");
      }, 20000);

      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        clearInterval(keepalive);
        unsubscribe();
      };

      cleanupFn = cleanup;
      request.signal.addEventListener("abort", cleanup, { once: true });

      sendChunk(`event: sync\ndata: ${JSON.stringify(initialState)}\n\n`);
    },
    cancel() {
      cleanupFn?.();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
