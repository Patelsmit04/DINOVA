import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { subscribeToShopOrders } from "@/lib/order-events";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let cleanupFn: () => void = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder();

      const send = (event: string, data: string) => {
        try {
          controller.enqueue(encoder.encode(`event: ${event}\n`));
          controller.enqueue(encoder.encode(`data: ${data}\n\n`));
        } catch {
          cleanupFn();
        }
      };

      try {
        send("ready", JSON.stringify({ shopId: session.shopId }));
      } catch {
        // Ignore
      }

      const unsubscribe = subscribeToShopOrders(session.shopId, (payload) => {
        try {
          controller.enqueue(encoder.encode(`event: message\n`));
          controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
        } catch {
          cleanupFn();
        }
      });

      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`event: heartbeat\n`));
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ ts: Date.now() })}\n\n`));
        } catch {
          cleanupFn();
        }
      }, 25000);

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
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
