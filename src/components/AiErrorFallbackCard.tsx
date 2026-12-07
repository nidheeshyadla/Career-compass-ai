import React, { useEffect, useState } from "react";
import { AlertCircle, Clock, RefreshCw } from "lucide-react";
import { AiServiceError, getActiveAiCooldown } from "../services/api";
import { TrustedPortalsSection } from "./TrustedPortalsSection";

interface AiErrorFallbackCardProps {
  error: unknown;
  onRetry?: () => void;
  loading?: boolean;
}

export const AiErrorFallbackCard: React.FC<AiErrorFallbackCardProps> = ({
  error,
  onRetry,
  loading = false,
}) => {
  const isAiErr = error instanceof AiServiceError;
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
      ? error
      : "The AI service is temporarily unavailable.";

  const initialSeconds = (() => {
    const active = getActiveAiCooldown().remainingSeconds;
    const fromErr = isAiErr ? error.retryAfterSeconds : 0;
    return Math.max(active, fromErr);
  })();

  const [secondsLeft, setSecondsLeft] = useState<number>(initialSeconds);

  useEffect(() => {
    const active = getActiveAiCooldown().remainingSeconds;
    const fromErr = error instanceof AiServiceError ? error.retryAfterSeconds : 0;
    setSecondsLeft(Math.max(active, fromErr));
  }, [error]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [secondsLeft]);

  const isRateLimit = isAiErr
    ? error.isRateLimit
    : message.toLowerCase().includes("quota") ||
      message.toLowerCase().includes("rate limit") ||
      message.toLowerCase().includes("429") ||
      message.toLowerCase().includes("busy");

  const isDailyQuota = isAiErr ? error.isDailyQuota : false;

  return (
    <div
      role="alert"
      className="rounded-xl border border-amber-300 bg-amber-50/90 p-4 sm:p-5 space-y-3.5 text-slate-800"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="w-4 h-4 text-amber-800 mt-0.5 shrink-0" />
        <div className="space-y-1 flex-1 min-w-0">
          <p className="text-xs sm:text-sm font-semibold text-navy-950">
            {isDailyQuota
              ? "Daily AI Quota Reached"
              : isRateLimit
              ? "AI Service Temporarily Busy"
              : "AI Request Could Not Complete"}
          </p>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{message}</p>
        </div>
      </div>

      {onRetry && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {secondsLeft > 0 ? (
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-900 tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              <span>Manual retry available in {secondsLeft}s</span>
            </p>
          ) : (
            <p className="text-xs text-slate-600">You can retry your AI request now.</p>
          )}

          <button
            type="button"
            disabled={loading || secondsLeft > 0}
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>{secondsLeft > 0 ? `Wait ${secondsLeft}s` : "Retry AI Request"}</span>
          </button>
        </div>
      )}

      <TrustedPortalsSection
        variant="compact"
        title="Explore Trusted Opportunity Portals While AI Recovers"
      />
    </div>
  );
};
