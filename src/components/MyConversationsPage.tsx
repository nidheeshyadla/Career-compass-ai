import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  Edit3,
  MessageSquarePlus,
  MessagesSquare,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type { AiConversation, NavPage } from "../types";

interface MyConversationsPageProps {
  conversations: AiConversation[];
  onContinueConversation: (conversationId: string) => void;
  onNewConversation: () => void;
  onRenameConversation: (conversationId: string, newTitle: string) => Promise<void>;
  onDeleteConversation: (conversationId: string) => Promise<void>;
  onNavigate: (page: NavPage) => void;
}

export const MyConversationsPage: React.FC<MyConversationsPageProps> = ({
  conversations,
  onContinueConversation,
  onNewConversation,
  onRenameConversation,
  onDeleteConversation,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [titleDraft, setTitleDraft] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.content.toLowerCase().includes(q))
    );
  }, [conversations, searchQuery]);

  const handleSaveRename = async (id: string) => {
    if (titleDraft.trim()) {
      await onRenameConversation(id, titleDraft.trim());
    }
    setEditingId(null);
    setTitleDraft("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 shadow-xs">
            <MessagesSquare className="w-5 h-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-navy-950">My Conversations</h1>
            <p className="text-sm text-slate-600 mt-1">
              Review, rename, continue, or remove your saved AI Query Solver chats stored privately in
              your account.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onNewConversation}
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
        >
          <MessageSquarePlus className="w-4 h-4" />
          <span>New AI Query Chat</span>
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conversation titles or messages..."
            aria-label="Search saved conversations"
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>
        <p className="text-xs text-slate-500 tabular-nums">
          Showing <strong className="text-navy-950">{filtered.length}</strong> of{" "}
          {conversations.length} conversations
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 shadow-sm text-center space-y-3">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 mx-auto">
            <MessagesSquare className="w-6 h-6" />
          </span>
          <p className="text-base font-semibold text-navy-950">
            {conversations.length === 0
              ? "No saved conversations yet"
              : "No conversations match your search"}
          </p>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            Ask a coding, study, or career question in AI Query Solver and it will automatically be
            saved here for future review.
          </p>
          <button
            type="button"
            onClick={onNewConversation}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs cursor-pointer"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span>Open AI Query Solver</span>
          </button>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          {filtered.map((conv) => {
            const isEditing = editingId === conv.id;
            const lastMsg = conv.messages[conv.messages.length - 1];
            return (
              <div
                key={conv.id}
                className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-start gap-3.5 flex-1 min-w-0">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100 mt-0.5">
                    <MessagesSquare className="w-4 h-4" />
                  </span>
                  <div className="space-y-1.5 flex-1 min-w-0">
                    {isEditing ? (
                      <div className="flex items-center gap-2 max-w-lg">
                        <input
                          type="text"
                          maxLength={140}
                          value={titleDraft}
                          onChange={(e) => setTitleDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") void handleSaveRename(conv.id);
                            if (e.key === "Escape") setEditingId(null);
                          }}
                          className="flex-1 rounded-lg border border-blue-600 px-3 py-1.5 text-sm text-slate-900 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => void handleSaveRename(conv.id)}
                          aria-label="Save title"
                          className="rounded-lg bg-blue-600 p-1.5 text-white hover:bg-blue-700 cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label="Cancel rename"
                          className="rounded-lg border border-slate-300 p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <h2 className="text-sm sm:text-base font-bold text-navy-950 truncate">
                        {conv.title}
                      </h2>
                    )}

                  {lastMsg && (
                    <p className="text-xs text-slate-600 line-clamp-2">{lastMsg.content}</p>
                  )}

                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {conv.messages.length} messages · Updated{" "}
                    {new Date(conv.updatedAtMs).toLocaleString()}
                  </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onContinueConversation(conv.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs cursor-pointer"
                  >
                    <span>Continue Chat</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(conv.id);
                      setTitleDraft(conv.title);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Rename</span>
                  </button>

                  {confirmDeleteId === conv.id ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          void onDeleteConversation(conv.id);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(conv.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
