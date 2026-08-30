"use client";

import { useState, useEffect, useRef } from "react";
import { Bell, CheckCircle2, UserCircle2, Receipt } from "lucide-react";
import { toast } from "sonner";

interface Notification {
  id: string;
  type: string;
  message: string;
  tableNumber: string | null;
  isRead: boolean;
  createdAt: string;
}

export function NotificationsBell() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const seenIds = useRef<Set<string>>(new Set());
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Play a pleasant double-chime sound using Web Audio API
  const playChime = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      const playNote = (freq: number, startTime: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        // Soft bell-like tone
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, startTime);
        
        // Quick attack, smooth decay
        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(0.5, startTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.6);
        
        osc.start(startTime);
        osc.stop(startTime + 0.6);
      };

      const now = ctx.currentTime;
      playNote(987.77, now);        // B5 note
      playNote(1318.51, now + 0.15); // E6 note
    } catch (err) {
      console.error("Audio playback failed", err);
    }
  };

  const fetchNotifications = async (initialLoad = false) => {
    try {
      const res = await fetch("/api/notifications");
      if (!res.ok) return;
      
      const data: Notification[] = await res.json();
      setNotifications(data);
      
      const unread = data.filter((n) => !n.isRead);
      setUnreadCount(unread.length);

      // Check for new notifications to trigger toast/sound
      if (!initialLoad) {
        const newUnread = unread.filter((n) => !seenIds.current.has(n.id));
        if (newUnread.length > 0) {
          playChime();
          newUnread.forEach((n) => {
            toast.info(n.message, {
              description: new Date(n.createdAt).toLocaleTimeString(),
              duration: 3500,
            });
          });
        }
      }

      // Update seen cache
      data.forEach((n) => seenIds.current.add(n.id));
    } catch {
      // silently fail polling
    }
  };

  useEffect(() => {
    fetchNotifications(true);
    const interval = setInterval(() => fetchNotifications(false), 10000); // Poll every 10s
    return () => clearInterval(interval);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const markAsRead = async (id: string) => {
    try {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      
      await fetch(`/api/notifications/${id}/read`, { method: "PUT" });
    } catch {
      // revert if failed, optional
    }
  };

  const markAllAsRead = async () => {
    try {
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      await fetch(`/api/notifications/all/read`, { method: "PUT" });
    } catch {
      // silently fail
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label="View notifications"
        className="relative inline-flex size-11 items-center justify-center rounded-2xl hover:bg-muted/80 active:scale-95 transition-all"
      >
        <Bell className="size-5 text-muted-foreground" />
        {unreadCount > 0 && (
          <span className="absolute top-2 right-2 flex size-2.5 items-center justify-center rounded-full bg-destructive text-[9px] font-bold text-destructive-foreground ring-2 ring-background animate-pulse" />
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] sm:w-85 max-w-sm rounded-3xl border bg-card shadow-2xl overflow-hidden z-50">
          <div className="flex items-center justify-between border-b px-4 py-3 bg-muted/20">
            <h3 className="font-semibold text-sm">Notifications</h3>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="text-xs font-semibold text-primary hover:underline p-1 min-h-[32px] flex items-center"
              >
                Mark all read
              </button>
            )}
          </div>
          
          <div className="max-h-[400px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                No notifications yet.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {notifications.map((n) => (
                  <button
                    key={n.id}
                    onClick={() => {
                      if (!n.isRead) markAsRead(n.id);
                    }}
                    className={`w-full text-left flex items-start gap-3 p-3.5 transition-colors hover:bg-muted/50 min-h-[52px] ${
                      !n.isRead ? "bg-primary/5" : ""
                    }`}
                  >
                    <div className={`mt-0.5 shrink-0 rounded-full p-1.5 ${
                      n.type === "CALL_STAFF" ? "bg-amber-500/10 text-amber-600" :
                      n.type === "REQUEST_BILL" ? "bg-emerald-500/10 text-emerald-600" :
                      n.type === "PAYMENT_INTENT" ? "bg-blue-500/10 text-blue-600" :
                      "bg-primary/10 text-primary"
                    }`}>
                      {n.type === "CALL_STAFF" ? <UserCircle2 className="size-4" /> :
                       n.type === "REQUEST_BILL" ? <Receipt className="size-4" /> :
                       n.type === "PAYMENT_INTENT" ? <CheckCircle2 className="size-4" /> :
                       <CheckCircle2 className="size-4" />}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className={`text-sm ${!n.isRead ? "font-semibold text-foreground" : "font-medium text-muted-foreground"}`}>
                        {n.message}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    {!n.isRead && (
                      <div className="shrink-0 size-2 rounded-full bg-primary mt-1.5" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
