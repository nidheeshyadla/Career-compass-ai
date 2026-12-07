import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Loader2,
  MessageSquarePlus,
  MessagesSquare,
  Send,
  Sparkles,
  User,
} from "lucide-react";
import { AiErrorFallbackCard } from "./AiErrorFallbackCard";
import { askAiQuerySolver } from "../services/api";
import type { AiChatMessage, AiConversation, CareerProfile, NavPage } from "../types";

interface AiQuerySolverPageProps {
  profile: CareerProfile;
  conversations: AiConversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string | null) => void;
  onSaveConversation: (params: {
    conversationId?: string | null;
    title: string;
    messages: AiChatMessage[];
  }) => Promise<AiConversation | null>;
  onNavigate: (page: NavPage) => void;
}

// Safe pure-React Markdown renderer (zero dangerouslySetInnerHTML)
function renderInlineTokens(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      return (
        <code
          key={idx}
          className="rounded bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[12px] font-mono text-navy-900"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
      return (
        <strong key={idx} className="font-semibold text-navy-950">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderFormattedTextBlock(text: string, keyPrefix: string): React.ReactNode {
  const lines = text.split("\n");
  const nodes: React.ReactNode[] = [];
  let listItems: string[] = [];
  let listOrdered = false;

  const flushList = (keySuffix: number) => {
    if (listItems.length === 0) return;
    if (listOrdered) {
      nodes.push(
        <ol key={`${keyPrefix}-ol-${keySuffix}`} className="list-decimal pl-5 space-y-1.5 text-sm text-slate-700">
          {listItems.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInlineTokens(item)}
            </li>
          ))}
        </ol>
      );
    } else {
      nodes.push(
        <ul key={`${keyPrefix}-ul-${keySuffix}`} className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
          {listItems.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInlineTokens(item)}
            </li>
          ))}
        </ul>
      );
    }
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList(idx);
      return;
    }

    if (trimmed.startsWith("### ")) {
      flushList(idx);
      nodes.push(
        <h4 key={`${keyPrefix}-h4-${idx}`} className="text-sm font-bold text-navy-950 pt-2">
          {renderInlineTokens(trimmed.slice(4))}
        </h4>
      );
      return;
    }

    if (trimmed.startsWith("## ") || trimmed.startsWith("# ")) {
      flushList(idx);
      const headingText = trimmed.startsWith("## ") ? trimmed.slice(3) : trimmed.slice(2);
      nodes.push(
        <h3 key={`${keyPrefix}-h3-${idx}`} className="text-base font-bold text-navy-950 pt-2">
          {renderInlineTokens(headingText)}
        </h3>
      );
      return;
    }

    const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      if (listOrdered && listItems.length > 0) flushList(idx);
      listOrdered = false;
      listItems.push(bulletMatch[1]);
      return;
    }

    const numberedMatch = trimmed.match(/^\d+\.\s+(.*)$/);
    if (numberedMatch) {
      if (!listOrdered && listItems.length > 0) flushList(idx);
      listOrdered = true;
      listItems.push(numberedMatch[1]);
      return;
    }

    flushList(idx);
    nodes.push(
      <p key={`${keyPrefix}-p-${idx}`} className="text-sm text-slate-700 leading-relaxed">
        {renderInlineTokens(trimmed)}
      </p>
    );
  });

  flushList(lines.length + 1);
  return <div className="space-y-2">{nodes}</div>;
}

const StructuredAnswerRenderer: React.FC<{ content: string }> = ({ content }) => {
  const segments = content.split(/```([a-zA-Z0-9_+-]*)\n?([\s\S]*?)```/g);
  const blocks: React.ReactNode[] = [];

  for (let i = 0; i < segments.length; i += 3) {
    const plainText = segments[i];
    if (plainText && plainText.trim()) {
      blocks.push(
        <React.Fragment key={`txt-${i}`}>
          {renderFormattedTextBlock(plainText, `blk-${i}`)}
        </React.Fragment>
      );
    }
    const lang = segments[i + 1];
    const codeBody = segments[i + 2];
    if (typeof codeBody === "string") {
      blocks.push(
        <div
          key={`code-${i}`}
          className="rounded-lg border border-navy-800/20 bg-navy-950 text-slate-100 overflow-hidden my-2"
        >
          <div className="px-3 py-1.5 bg-navy-900 border-b border-white/10 text-[11px] font-mono text-slate-300 uppercase">
            {lang || "code"}
          </div>
          <pre className="p-3.5 overflow-x-auto text-xs font-mono leading-relaxed">
            <code>{codeBody.trimEnd()}</code>
          </pre>
        </div>
      );
    }
  }

  return <div className="space-y-2">{blocks}</div>;
};

export const AiQuerySolverPage: React.FC<AiQuerySolverPageProps> = ({
  profile,
  conversations,
  activeConversationId,
  onSelectConversation,
  onSaveConversation,
  onNavigate,
}) => {
  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? null,
    [conversations, activeConversationId]
  );

  const [messages, setMessages] = useState<AiChatMessage[]>(
    () => activeConversation?.messages ?? []
  );
  const [chatTitle, setChatTitle] = useState(
    () => activeConversation?.title ?? "New Career & Study Query"
  );
  const [questionInput, setQuestionInput] = useState("");
  const [followUps, setFollowUps] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastSubmittedQuestion, setLastSubmittedQuestion] = useState<string | null>(null);
  const inFlightRef = useRef(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (activeConversation) {
      setMessages(activeConversation.messages);
      setChatTitle(activeConversation.title);
    } else {
      setMessages([]);
      setChatTitle("New Career & Study Query");
    }
    setError(null);
    setFollowUps([]);
  }, [activeConversation]);

  const handleNewChat = () => {
    onSelectConversation(null);
    setMessages([]);
    setChatTitle("New Career & Study Query");
    setFollowUps([]);
    setError(null);
    setQuestionInput("");
  };

  const handleCopyAnswer = async (msgId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(msgId);
      window.setTimeout(() => setCopiedId((prev) => (prev === msgId ? null : prev)), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const submitQuery = async (rawQuestion: string) => {
    const clean = rawQuestion.trim();
    if (clean.length < 2 || inFlightRef.current) return;

    inFlightRef.current = true;
    setLoading(true);
    setError(null);
    setLastSubmittedQuestion(clean);

    const userMessage: AiChatMessage = {
      id: `msg_u_${Date.now()}`,
      role: "user",
      content: clean,
      createdAt: new Date().toISOString(),
    };

    const historyForRequest = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const optimisticMessages = [...messages, userMessage];
    setMessages(optimisticMessages);
    setQuestionInput("");

    try {
      const response = await askAiQuerySolver({
        profile,
        question: clean,
        history: historyForRequest,
      });

      const assistantMessage: AiChatMessage = {
        id: `msg_a_${Date.now()}`,
        role: "assistant",
        content: response.answerMarkdown,
        createdAt: new Date().toISOString(),
      };

      const nextMessages = [...optimisticMessages, assistantMessage];
      setMessages(nextMessages);
      setFollowUps(response.followUpQuestions ?? []);

      const resolvedTitle =
        activeConversationId && chatTitle !== "New Career & Study Query"
          ? chatTitle
          : response.suggestedTitle || clean.slice(0, 60);
      setChatTitle(resolvedTitle);

      const saved = await onSaveConversation({
        conversationId: activeConversationId,
        title: resolvedTitle,
        messages: nextMessages,
      });
      if (saved && saved.id !== activeConversationId) {
        onSelectConversation(saved.id);
      }

      window.setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 80);
    } catch (err) {
      // Restore input and roll back optimistic unanswered message on error
      setMessages(messages);
      setQuestionInput(clean);
      setError(err);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitQuery(questionInput);
  };

  const starterPrompts = [
    `Explain REST APIs vs GraphQL with a clean Node.js example for ${profile.targetRole}`,
    `How should a ${profile.branch} student explain academic projects in technical interviews?`,
    "Give me a step-by-step example of time and space complexity using Big-O notation",
    "What is the difference between SQL JOINs (INNER, LEFT, RIGHT) with sample tables?",
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 border border-blue-100 shadow-xs">
            <Sparkles className="w-5 h-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-navy-950">AI Query Solver</h1>
            <p className="text-sm text-slate-600 mt-1">
              Ask any educational, coding, engineering, or career preparation question with multi-turn
              context. Every chat is saved automatically to your account.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate("conversations")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition-colors cursor-pointer"
          >
            <MessagesSquare className="w-3.5 h-3.5" />
            <span>My Conversations ({conversations.length})</span>
          </button>
          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs cursor-pointer"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span>New Chat</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Saved Conversations Quick Selector */}
        <aside className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Recent Chats
            </h2>
            <button
              type="button"
              onClick={handleNewChat}
              className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              + New
            </button>
          </div>

          {conversations.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              Your saved conversations will appear here as soon as you ask your first question.
            </p>
          ) : (
            <ul className="space-y-1 max-h-[420px] overflow-y-auto pr-1">
              {conversations.slice(0, 12).map((conv) => {
                const selected = conv.id === activeConversationId;
                return (
                  <li key={conv.id}>
                    <button
                      type="button"
                      onClick={() => onSelectConversation(conv.id)}
                      className={`w-full text-left rounded-lg px-3 py-2.5 transition-colors cursor-pointer ${
                        selected
                          ? "bg-blue-600 text-white shadow-xs"
                          : "hover:bg-blue-50/70 text-slate-800"
                      }`}
                    >
                      <p className="text-xs font-semibold truncate">{conv.title}</p>
                      <p
                        className={`text-[11px] mt-0.5 tabular-nums ${
                          selected ? "text-blue-100" : "text-slate-500"
                        }`}
                      >
                        {conv.messages.length} messages ·{" "}
                        {new Date(conv.updatedAtMs).toLocaleDateString()}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        {/* Main Chat Thread */}
        <section className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white shadow-sm flex flex-col min-h-[540px]">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-navy-950 truncate">{chatTitle}</p>
              <p className="text-xs text-slate-500 truncate">
                Tailored to {profile.branch} · Target: {profile.targetRole}
              </p>
            </div>
            <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
          </div>

          <div className="flex-1 p-5 space-y-5 overflow-y-auto max-h-[540px] bg-slate-50/50">
            {messages.length === 0 ? (
              <div className="py-6 space-y-5">
                <div className="text-center max-w-md mx-auto space-y-2.5">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 border border-blue-100 mx-auto">
                    <Sparkles className="w-6 h-6" />
                  </span>
                  <h2 className="text-base font-bold text-navy-950">
                    Ask anything about coding, concepts, or career prep
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Get structured headings, examples, and code blocks with full conversation memory.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {starterPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void submitQuery(prompt)}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 text-left text-xs text-slate-700 hover:border-blue-400 hover:bg-blue-50/50 transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {msg.role === "assistant" && (
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white shrink-0 mt-0.5">
                      <Sparkles className="w-3.5 h-3.5" />
                    </span>
                  )}

                  <div
                    className={`max-w-[90%] rounded-xl px-4 py-3 ${
                      msg.role === "user"
                        ? "bg-blue-600 text-white text-sm shadow-xs"
                        : "bg-white border border-slate-200 text-slate-800 w-full"
                    }`}
                  >
                    {msg.role === "user" ? (
                      <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                    ) : (
                      <div className="space-y-3">
                        <StructuredAnswerRenderer content={msg.content} />
                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                          <span className="text-[11px] text-slate-400">
                            Gemini Mentor · {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleCopyAnswer(msg.id, msg.content)}
                            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50/60 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 transition-colors cursor-pointer"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-700" />
                                <span className="text-emerald-700">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copy Answer</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {msg.role === "user" && (
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-blue-100 text-blue-700 shrink-0 mt-0.5">
                      <User className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
              ))
            )}

            {loading && (
              <div className="flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs sm:text-sm text-blue-900">
                <Loader2 className="w-4 h-4 animate-spin text-blue-600 shrink-0" />
                <span>Generating structured explanation with Gemini AI...</span>
              </div>
            )}

            {Boolean(error) && (
              <AiErrorFallbackCard
                error={error}
                loading={loading}
                onRetry={
                  lastSubmittedQuestion ? () => void submitQuery(lastSubmittedQuestion) : undefined
                }
              />
            )}

            {followUps.length > 0 && !loading && (
              <div className="pt-2 space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-500">
                  Suggested follow-up questions:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {followUps.map((fq) => (
                    <button
                      key={fq}
                      type="button"
                      onClick={() => void submitQuery(fq)}
                      className="rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 text-xs text-blue-800 text-left transition-colors cursor-pointer"
                    >
                      {fq}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={handleSubmitForm}
            className="p-4 border-t border-slate-200 bg-white rounded-b-2xl flex flex-col sm:flex-row gap-2.5"
          >
            <label htmlFor="query-solver-input" className="sr-only">
              Ask your question
            </label>
            <textarea
              id="query-solver-input"
              rows={2}
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void submitQuery(questionInput);
                }
              }}
              placeholder="Ask any study, coding, branch, or career question... (Press Enter to send, Shift+Enter for newline)"
              maxLength={2000}
              className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 resize-none"
            />
            <button
              type="submit"
              disabled={loading || questionInput.trim().length < 2}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-xs disabled:opacity-50 transition-colors shrink-0 cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>Send</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
