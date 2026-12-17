"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Coins, Loader2, ShieldCheck, X } from "lucide-react";
import { coinsApi } from "@/lib/api/coins";
import { extractApiErrorMessage } from "@/lib/api/client";

const CASHFREE_SDK_URL = "https://sdk.cashfree.com/js/v3/cashfree.js";

type CashfreeInstance = {
  checkout: (args: {
    paymentSessionId: string;
    redirectTarget?: string;
  }) => void;
};

type CashfreeFactory = (opts: { mode: "sandbox" | "production" }) => CashfreeInstance;

function loadCashfreeSdk(): Promise<CashfreeFactory | null> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(null);
      return;
    }

    const existing = (window as unknown as { Cashfree?: CashfreeFactory }).Cashfree;
    if (existing) {
      resolve(existing);
      return;
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${CASHFREE_SDK_URL}"]`
    );
    if (existingScript) {
      existingScript.addEventListener("load", () => {
        resolve((window as unknown as { Cashfree?: CashfreeFactory }).Cashfree ?? null);
      });
      existingScript.addEventListener("error", () => resolve(null));
      return;
    }

    const script = document.createElement("script");
    script.src = CASHFREE_SDK_URL;
    script.async = true;
    script.onload = () => {
      resolve((window as unknown as { Cashfree?: CashfreeFactory }).Cashfree ?? null);
    };
    script.onerror = () => resolve(null);
    document.body.appendChild(script);
  });
}

interface CoinPackModalProps {
  open: boolean;
  returnDocumentId: string | null;
  personName?: string;
  onClose: () => void;
  onError?: (message: string) => void;
}

export function CoinPackModal({
  open,
  returnDocumentId,
  personName,
  onClose,
  onError,
}: CoinPackModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Preload Cashfree SDK as soon as the modal opens
  useEffect(() => {
    if (open) {
      void loadCashfreeSdk();
    }
  }, [open]);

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

  const packsQuery = useQuery({
    queryKey: ["candidate-coin-packs"],
    queryFn: coinsApi.getPacks,
    enabled: open,
  });

  const buyMutation = useMutation({
    mutationFn: async (packCode: string) => {
      const [order, cashfree] = await Promise.all([
        coinsApi.createOrder({
          pack_code: packCode,
          return_document_id: returnDocumentId,
        }),
        loadCashfreeSdk(),
      ]);
      return { order, cashfree };
    },
    onSuccess: ({ order, cashfree }) => {
      if (cashfree && order.payment_session_id) {
        const mode =
          order.cashfree_env === "SANDBOX" ? "sandbox" : "production";
        cashfree({ mode }).checkout({
          paymentSessionId: order.payment_session_id,
          redirectTarget: "_self",
        });
        return;
      }

      onError?.(
        "Cashfree checkout SDK did not load. Please disable ad-blockers or refresh and try again."
      );
    },
    onError: (err) => {
      onError?.(extractApiErrorMessage(err));
    },
  });

  if (!open || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-[#041E42]/60 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="w-full max-w-lg rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FBF7F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#9A6F26] ring-1 ring-[#C69749]/40">
              <Coins className="h-3.5 w-3.5" />
              <span>Balance: {packsQuery.data?.balance ?? 0} Coin(s)</span>
            </div>
            <h2 className="mt-2 text-lg font-semibold text-[#041E42]">
              Unlock {personName ? `${personName}'s CV` : "This CV Profile"}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Your own CV is always free. Creating a CV for someone else costs{" "}
              <strong className="text-[#041E42]">1 Works24 Coin</strong> per
              person—once unlocked, future edits, versions, and downloads are
              free.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#041E42]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-2.5">
          {packsQuery.isLoading ? (
            <div className="space-y-2.5">
              <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
            </div>
          ) : (
            (packsQuery.data?.packs ?? []).map((pack) => (
              <div
                key={pack.pack_code}
                className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                  pack.recommended
                    ? "border-[#C69749] bg-[#FBF7F0]"
                    : "border-slate-200 bg-white hover:border-[#C69749]/60"
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-[#041E42]">
                      {pack.name}
                    </p>
                    {pack.recommended && (
                      <span className="rounded-full bg-[#041E42] px-2 py-0.5 text-[10px] font-semibold text-[#C69749]">
                        Start Here
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {pack.coins} Works24 Coin{pack.coins > 1 ? "s" : ""} · ₹
                    {pack.per_coin_inr}/coin · No expiry
                  </p>
                </div>

                <button
                  type="button"
                  disabled={buyMutation.isPending}
                  onClick={() => buyMutation.mutate(pack.pack_code)}
                  className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0A2E5C] disabled:opacity-60"
                >
                  {buyMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C69749]" />
                  ) : null}
                  <span>Buy {pack.price_display}</span>
                </button>
              </div>
            ))
          )}
        </div>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-[#C69749]" />
          <span>
            Secured by Cashfree. After payment, you return right back to your
            saved CV.
          </span>
        </p>
      </div>
    </div>,
    document.body
  );
}