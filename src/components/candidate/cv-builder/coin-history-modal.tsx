"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowDownLeft, ArrowUpRight, Coins, X } from "lucide-react";
import { coinsApi } from "@/lib/api/coins";

interface CoinHistoryModalProps {
  open: boolean;
  onClose: () => void;
  onBuyCoins: () => void;
}

export function CoinHistoryModal({
  open,
  onClose,
  onBuyCoins,
}: CoinHistoryModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const historyQuery = useQuery({
    queryKey: ["candidate-coin-history"],
    queryFn: () => coinsApi.getHistory(50, 0),
    enabled: open,
  });

  if (!open || !mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] flex items-end justify-center bg-[#041E42]/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FBF7F0] text-[#9A6F26] ring-1 ring-[#C69749]/40">
              <Coins className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#041E42]">
                Works24 Coin History
              </h2>
              <p className="text-xs text-slate-500 tabular-nums">
                Current Balance: {historyQuery.data?.balance ?? 0} Coin(s)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close coin history"
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#041E42]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {historyQuery.isLoading ? (
            <div className="space-y-2.5">
              <div className="h-14 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-14 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-14 animate-pulse rounded-xl bg-slate-100" />
            </div>
          ) : (historyQuery.data?.items?.length ?? 0) === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
              No coin transactions yet. Your own CV is always free!
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {historyQuery.data?.items.map((tx) => {
                const isCredit = tx.coins_delta > 0;
                return (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          isCredit
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {isCredit ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#041E42] sm:text-sm">
                          {tx.description}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {new Date(tx.created_at).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right tabular-nums">
                      <p
                        className={`text-sm font-semibold ${
                          isCredit ? "text-emerald-700" : "text-[#041E42]"
                        }`}
                      >
                        {isCredit ? "+" : ""}
                        {tx.coins_delta}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        Bal: {tx.balance_after}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 cursor-pointer items-center rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onBuyCoins();
            }}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-4 text-xs font-semibold text-white hover:bg-[#0A2E5C]"
          >
            <Coins className="h-3.5 w-3.5 text-[#C69749]" />
            <span>Buy Coins</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}