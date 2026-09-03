import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { subscribeToShopOrders } from "@/lib/order-events";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let cleanupFn: () => void = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder();

      // Send initial padding and ready event to immediately bypass any proxy buffering
      try {
        controller.enqueue(encoder.encode(": " + " ".repeat(1024) + "\n\n"));
        controller.enqueue(encoder.encode(`event: ready\ndata: ${JSON.stringify({ shopId: session.shopId })}\n\n`));
      } catch {
        // Ignore
      }

      const unsubscribe = subscribeToShopOrders(session.shopId, (payload) => {
        try {
          controller.enqueue(encoder.encode(`event: message\ndata: ${payload}\n\n`));
        } catch {
          cleanupFn();
        }
      });

      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: ping\n\nevent: heartbeat\ndata: ${JSON.stringify({ ts: Date.now() })}\n\n`));
        } catch {
          cleanupFn();
        }
      }, 15000);

      let closed = false;
      cleanupFn = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {}
      };
    },
    cancel() {
      cleanupFn();
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform, no-store, must-revalidate",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no",
      "Content-Encoding": "none",
      "Pragma": "no-cache",
    },
  });
}
