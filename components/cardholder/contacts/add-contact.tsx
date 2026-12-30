"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { addReceivedContact } from "@/lib/services/contact";

const FIELDS = [
  ["firstName", "First name", "text", 100],
  ["lastName", "Last name", "text", 100],
  ["phone", "Phone", "tel", 30],
  ["email", "Email", "email", 254],
  ["note", "Note", "text", 1000],
] as const;

export default function AddContact({
  profileId,
  accessToken,
  onAdded,
  className,
}: {
  profileId: string;
  accessToken: string;
  onAdded: () => void;
  className: string;
}) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const reachable = Boolean(values.phone?.trim() || values.email?.trim());

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const contact = Object.fromEntries(Object.entries(values).filter(([, v]) => v.trim()));
      await addReceivedContact({ profileId, accessToken, contact });
      toast.success("Contact added");
      setValues({});
      setOpen(false);
      onAdded();
    } catch (err: any) {
      const message = err?.response?.data?.message;
      toast.error(Array.isArray(message) ? message.join(". ") : message || "Could not add this contact");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" /> Add contact
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="w-full gap-0 overflow-y-auto border-white/10 bg-[#131313] p-6 text-[#F5F3EE] sm:max-w-[400px]">
          <form onSubmit={save} className="flex flex-col gap-4 pt-6">
            <SheetTitle className="text-xl font-bold text-[#F5F3EE]">Add contact</SheetTitle>
            <SheetDescription className="text-sm text-[#9A9A9A]">
              Give at least a phone number or an email address.
            </SheetDescription>
            {FIELDS.map(([key, label, type, max]) => (
              <label key={key} className="flex flex-col gap-1.5 text-sm text-[#9A9A9A]">
                {label}
                <input
                  type={type}
                  maxLength={max}
                  value={values[key] ?? ""}
                  onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
                  className="min-h-11 rounded-xl border border-white/12 bg-transparent px-4 text-[#F5F3EE] outline-none focus:border-cp-primary"
                />
              </label>
            ))}
            <button
              type="submit"
              disabled={busy || !reachable}
              className="min-h-11 rounded-full bg-cp-primary text-sm font-semibold text-cp-on-primary hover:bg-cp-primary-hover disabled:opacity-50"
            >
              {busy ? "Saving…" : "Save contact"}
            </button>
          </form>
        </SheetContent>
      </Sheet>
    </>
  );
}
