import { EventEmitter } from "events";
import { getSupabaseAdmin } from "./supabase/admin";

type RealtimeEventType =
  | "ORDER_CREATED"
  | "ORDER_STATUS_UPDATED"
  | "ORDER_STATUS_CHANGED"
  | "WAITER_CALLED"
  | "BILL_REQUESTED"
  | "TABLE_UPDATED"
  | "MENU_UPDATED"
  | "NOTIFICATION_UPDATED";

type RealtimeEvent = {
  type: RealtimeEventType;
  payload: any;
  timestamp: number;
};

class RealtimeBroadcaster extends EventEmitter {
  private static instance: RealtimeBroadcaster;

  private constructor() {
    super();
    this.setMaxListeners(200);
  }

  public static getInstance(): RealtimeBroadcaster {
    if (!RealtimeBroadcaster.instance) {
      RealtimeBroadcaster.instance = new RealtimeBroadcaster();
    }
    return RealtimeBroadcaster.instance;
  }

  public broadcast(type: RealtimeEvent["type"], payload: any) {
    const event: RealtimeEvent = {
      type,
      payload,
      timestamp: Date.now(),
    };

    // 1. Emit locally for active SSE stream connections
    this.emit("event", event);

    // 2. Broadcast via Supabase Realtime channel if configured
    try {
      const supabaseAdmin = getSupabaseAdmin();
      supabaseAdmin
        .channel("desi-swaad-live")
        .send({
          type: "broadcast",
          event: type,
          payload,
        })
        .catch(() => {});
    } catch (err) {
      // Ignore if Supabase URL is placeholder
    }
  }
}

// Attach to globalThis to preserve across Next.js dev reloads
const globalForBroadcaster = globalThis as unknown as {
  broadcaster: RealtimeBroadcaster | undefined;
};

export const realtime = globalForBroadcaster.broadcaster ?? RealtimeBroadcaster.getInstance();

if (process.env.NODE_ENV !== "production") {
  globalForBroadcaster.broadcaster = realtime;
}
