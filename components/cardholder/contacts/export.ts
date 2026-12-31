export interface ReceivedContact {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
  note?: string | null;
  /** How it arrived; absent on older rows. */
  source?: "LEFT_ON_CARD" | "ADDED_BY_OWNER" | null;
  createdAt: string;
  contactProfile?: {
    name?: string | null;
    position?: string | null;
    location?: string | null;
    profilePhoto?: string | null;
    slug?: string | null;
  } | null;
}

export function contactName(c: ReceivedContact): string {
  return (
    c.contactProfile?.name ||
    [c.firstName, c.lastName].filter(Boolean).join(" ") ||
    "Unnamed contact"
  );
}

/** Save text as a file from the browser. */
export function download(name: string, type: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Strangers type these values, so a cell that a spreadsheet would read as a
 * formula is made plain text. A leading + on a phone number is left alone.
 */
function cell(value: unknown): string {
  let v = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(v) && !/^\+[\d\s()-]+$/.test(v)) v = `'${v}`;
  return `"${v.replace(/"/g, '""')}"`;
}

export function csv(rows: unknown[][]): string {
  return "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
}

export function vcard(c: ReceivedContact): string {
  const esc = (v: string) =>
    v.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([;,])/g, "\\$1");
  return [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${esc(contactName(c))}`,
    `N:${esc(c.lastName ?? "")};${esc(c.firstName ?? contactName(c))};;;`,
    c.phone ? `TEL;TYPE=CELL:${esc(c.phone)}` : null,
    c.email ? `EMAIL:${esc(c.email)}` : null,
    c.note ? `NOTE:${esc(c.note)}` : null,
    "END:VCARD",
  ]
    .filter(Boolean)
    .join("\r\n");
}

/** wa.me wants the country code; a local Nigerian number starts with 0. */
export function whatsappNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length === 11 && digits.startsWith("0")
    ? `234${digits.slice(1)}`
    : digits;
}
