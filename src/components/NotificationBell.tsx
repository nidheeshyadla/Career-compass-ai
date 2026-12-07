import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  BriefcaseBusiness,
  Check,
  CheckCheck,
  Clock,
  FileCheck2,
  Map,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import type { AppNotification, NavPage, NotificationType } from "../types";

interface NotificationBellProps {
  notifications: AppNotification[];
  onMarkRead: (id: string) => void | Promise<void>;
  onMarkAllRead: () => void | Promise<void>;
  onDelete: (id: string) => void | Promise<void>;
  onNavigate: (page: NavPage) => void;
  onScheduleStudyReminder?: (topicTitle: string, targetPage?: NavPage) => Promise<void>;
  defaultReminderTopic?: string;
}

const CATEGORY_META: Record<
  NotificationType,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    tone: string;
  }
> = {
  opportunity: {
    label: "Job Opportunity",
    icon: BriefcaseBusiness,
    tone: "bg-blue-50 text-blue-700 border-blue-200",
  },
  internship: {
    label: "Internship",
    icon: BriefcaseBusiness,
    tone: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  pdf_available: {
    label: "Course PDF Ready",
    icon: FileCheck2,
    tone: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  learning_reminder: {
    label: "Learning Reminder",
    icon: Clock,
    tone: "bg-amber-50 text-amber-700 border-amber-200",
  },
  roadmap_update: {
    label: "Roadmap Update",
    icon: Map,
    tone: "bg-sky-50 text-sky-700 border-sky-200",
  },
  account: {
    label: "Account Update",
    icon: ShieldCheck,
    tone: "bg-slate-100 text-slate-700 border-slate-200",
  },
};

function formatTimeAgo(ms: number): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return "Just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export const NotificationBell: React.FC<NotificationBellProps> = ({
  notifications,
  onMarkRead,
  onMarkAllRead,
  onDelete,
  onNavigate,
  onScheduleStudyReminder,
  defaultReminderTopic = "Today's 4-hour Roadmap Focus",
}) => {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [savingReminder, setSavingReminder] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const visibleNotifications = useMemo(() => {
    if (filter === "unread") return notifications.filter((n) => !n.read);
    return notifications;
  }, [notifications, filter]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const handleOpenTarget = (item: AppNotification) => {
    if (!item.read) {
      void onMarkRead(item.id);
    }
    if (item.targetPage) {
      setOpen(false);
      onNavigate(item.targetPage);
    }
  };

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}
        aria-expanded={open}
        className="relative inline-flex items-center justify-center h-9 w-9 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 transition-colors cursor-pointer"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold inline-flex items-center justify-center tabular-nums shadow-xs">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications panel"
          className="absolute right-0 mt-2 w-[340px] sm:w-[390px] max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white shadow-xl z-50 overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/70">
            <div>
              <h3 className="font-display text-sm font-bold text-navy-950">Notifications</h3>
              <p className="text-[11px] text-slate-500">
                {unreadCount > 0
                  ? `${unreadCount} unread workspace update${unreadCount === 1 ? "" : "s"}`
                  : "All caught up"}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void onMarkAllRead()}
                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          <div className="px-4 py-2 border-b border-slate-100 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                filter === "all"
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter("unread")}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                filter === "unread"
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-100">
            {visibleNotifications.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-600 mx-auto">
                  <Bell className="w-5 h-5" />
                </div>
                <p className="text-xs font-semibold text-navy-950">
                  {filter === "unread" ? "No unread notifications" : "No notifications yet"}
                </p>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Real alerts appear here when you save a roadmap, a requested Course PDF becomes
                  available, or you set a learning reminder.
                </p>
              </div>
            ) : (
              visibleNotifications.map((item) => {
                const meta = CATEGORY_META[item.category] ?? CATEGORY_META.account;
                const Icon = meta.icon;
                return (
                  <div
                    key={item.id}
                    className={`p-3.5 transition-colors ${
                      item.read ? "bg-white" : "bg-blue-50/45"
                    } hover:bg-slate-50`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${meta.tone}`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            {meta.label}
                          </span>
                          <span className="text-[10px] text-slate-400 tabular-nums">
                            {formatTimeAgo(item.createdAtMs)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenTarget(item)}
                          className="text-left w-full mt-0.5 cursor-pointer"
                        >
                          <p className="text-xs font-semibold text-navy-950 leading-snug">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                            {item.message}
                          </p>
                        </button>
                        <div className="mt-2 flex items-center gap-2">
                          {!item.read && (
                            <button
                              type="button"
                              onClick={() => void onMarkRead(item.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                            >
                              <Check className="w-3 h-3" />
                              <span>Mark read</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void onDelete(item.id)}
                            aria-label={`Delete notification ${item.title}`}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 cursor-pointer ml-auto"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {onScheduleStudyReminder && (
            <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500 truncate">
                Need a study nudge?
              </span>
              <button
                type="button"
                disabled={savingReminder}
                onClick={async () => {
                  setSavingReminder(true);
                  try {
                    await onScheduleStudyReminder(defaultReminderTopic, "roadmap");
                  } finally {
                    setSavingReminder(false);
                  }
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-60 cursor-pointer shrink-0"
              >
                <Clock className="w-3 h-3" />
                <span>{savingReminder ? "Adding..." : "Add Study Reminder"}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
