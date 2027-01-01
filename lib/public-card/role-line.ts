/** "Fashion designer · Adaeze Stitches": the job title with the company beside it. */
export function roleLine(profile: { position?: string | null; company?: string | null }) {
  return [profile.position, profile.company]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(" · ");
}
