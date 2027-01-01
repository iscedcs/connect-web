/** The contact file a visitor saves from a card (vCard 3.0, the version phones read best). */

export type ContactFile = {
  name: string;
  title?: string | null;
  company?: string | null;
  /** The main number first. */
  phones: { number: string; label?: string | null }[];
  emails: string[];
  websites: { url: string; label?: string | null }[];
  /** A small JPEG, base64. */
  photo?: string | null;
};

/** Commas, semicolons and line breaks would otherwise split a value or add false lines. */
function escape(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

/** Addresses and numbers are not escaped, so they must stay on one line. */
function oneLine(value: string) {
  return value.replace(/[\u0000-\u001f\u007f]+/g, "").trim();
}

/** Lines longer than 75 bytes continue on the next line after a space. */
function fold(line: string) {
  let out = "";
  let used = 0;
  for (const char of line) {
    const code = char.codePointAt(0)!;
    const size = code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
    if (used + size > 75) {
      out += "\r\n ";
      used = 1;
    }
    out += char;
    used += size;
  }
  return out;
}

/** The format wants the name in parts as well: family name, then the rest. */
function nameParts(name: string) {
  const words = name.split(/\s+/).filter(Boolean);
  const family = words.length > 1 ? words.pop()! : "";
  return `${escape(family)};${escape(words.join(" "))};;;`;
}

function phoneType(label?: string | null) {
  if (/work|office|business/i.test(label ?? "")) return "WORK";
  if (/home/i.test(label ?? "")) return "HOME";
  return "CELL";
}

export function buildContactFile(c: ContactFile) {
  const name = c.name.replace(/\s+/g, " ").trim() || "LYNCON User";
  const lines = ["BEGIN:VCARD", "VERSION:3.0", `N:${nameParts(name)}`, `FN:${escape(name)}`];
  if (c.company?.trim()) lines.push(`ORG:${escape(c.company.trim())}`);
  if (c.title?.trim()) lines.push(`TITLE:${escape(c.title.trim())}`);

  const phones = [...new Map(c.phones.map((p) => [oneLine(p.number), p])).entries()].filter(([n]) => n);
  phones.forEach(([number, p], i) => {
    lines.push(`TEL;TYPE=${phoneType(p.label)}${i === 0 ? ",PREF" : ""}:${number}`);
  });

  for (const email of new Set(c.emails.map(oneLine).filter(Boolean))) {
    lines.push(`EMAIL;TYPE=INTERNET:${email}`);
  }

  // Grouped with a label, so an iPhone says "Instagram" beside the address.
  const seen = new Set<string>();
  for (const site of c.websites) {
    const url = oneLine(site.url);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const group = `item${seen.size}`;
    lines.push(`${group}.URL:${url}`);
    if (site.label?.trim()) lines.push(`${group}.X-ABLabel:${escape(site.label.trim())}`);
  }

  if (c.photo) lines.push(`PHOTO;ENCODING=b;TYPE=JPEG:${c.photo}`);
  lines.push("END:VCARD");
  return lines.map(fold).join("\r\n") + "\r\n";
}
