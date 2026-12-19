'use client';

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { SendHorizonal, Copy, Check } from "lucide-react";
import type { PublicWalletProfile } from "@/lib/services/wallet";

interface SendMoneyButtonProps {
  recipientName: string;
  recipientPhoto?: string;
  recipientPosition?: string;
  wallet: PublicWalletProfile;
  /** Custom trigger; gets a function that opens the dialog. */
  renderTrigger?: (open: () => void) => React.ReactNode;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback silently
    }
  };

  return (
    <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-white/[0.06] border border-white/10">
      <div className="min-w-0">
        <p className="text-[10px] text-white/40 uppercase tracking-wider mb-0.5">
          {label}
        </p>
        <p className="text-sm font-mono text-white truncate">{value}</p>
      </div>
      <button
        onClick={handleCopy}
        className="shrink-0 text-white/50 hover:text-white transition"
        title="Copy"
      >
        {copied ? (
          <Check className="w-4 h-4 text-emerald-400" />
        ) : (
          <Copy className="w-4 h-4" />
        )}
      </button>
    </div>
  );
}

export default function SendMoneyButton({
  recipientName,
  recipientPhoto,
  recipientPosition,
  wallet,
  renderTrigger,
}: SendMoneyButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {renderTrigger ? (
        renderTrigger(() => setOpen(true))
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="px-5 py-2 bg-white text-black rounded-full text-xs font-medium flex items-center gap-1.5 hover:bg-white/90 transition cursor-pointer"
        >
          <SendHorizonal className="w-3.5 h-3.5" />
          Send money
        </button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-[#0d0d0d] border border-white/10 text-white max-w-sm rounded-3xl p-0 overflow-hidden gap-0">
          <DialogHeader className="px-5 pt-5 pb-0">
            <DialogTitle className="text-base font-semibold">
              Send money
            </DialogTitle>
          </DialogHeader>

          <div className="px-5 pt-4 pb-5 space-y-4">
            {/* Recipient card */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
              <Avatar className="w-11 h-11 shrink-0">
                <AvatarImage
                  src={recipientPhoto}
                  alt={recipientName}
                  className="object-cover"
                />
                <AvatarFallback className="bg-white/10 text-white text-sm font-semibold">
                  {getInitials(recipientName)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-sm truncate">
                  {recipientName}
                </p>
                {recipientPosition && (
                  <p className="text-xs text-white/50 truncate">
                    {recipientPosition}
                  </p>
                )}
                <p className="text-[11px] text-emerald-400 mt-0.5 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                  ISCE Wallet active
                </p>
              </div>
            </div>

            {/* Payment details */}
            <div className="space-y-2">
              {wallet.isceTag && (
                <CopyField label="ISCE Tag" value={wallet.isceTag} />
              )}
              {wallet.accountNumber && (
                <CopyField
                  label={
                    wallet.bankName
                      ? `Account · ${wallet.bankName}`
                      : "Virtual Account Number"
                  }
                  value={wallet.accountNumber}
                />
              )}
              {wallet.accountName && (
                <CopyField label="Account Name" value={wallet.accountName} />
              )}
            </div>

            {wallet.txLimit != null && (
              <p className="text-[11px] text-white/30 text-center">
                Single tx limit: ₦{wallet.txLimit.toLocaleString("en-NG")}
              </p>
            )}

            <Button
              variant="ghost"
              onClick={() => setOpen(false)}
              className="w-full rounded-xl text-white/60 hover:text-white hover:bg-white/5"
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
