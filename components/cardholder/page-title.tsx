/** Title block shared by the signed-in screens: a small label, the heading and one line under it. */
export default function PageTitle({
  eyebrow,
  title,
  text,
  actions,
}: {
  eyebrow: string;
  title: string;
  text?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-5">
      <div className="flex min-w-0 flex-col gap-2.5">
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9A9A9A]">{eyebrow}</span>
        <h1 className="text-[28px] font-bold leading-[1.05] tracking-[-0.035em] lg:text-4xl">{title}</h1>
        {text && <p className="max-w-[640px] text-base leading-normal text-[#B8B5AE]">{text}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
    </div>
  );
}

/** The page frame the redesigned screens share. */
export function Screen({ children, narrow = false }: { children: React.ReactNode; narrow?: boolean }) {
  return (
    <main
      className={`mx-auto flex w-full ${narrow ? "max-w-[760px]" : "max-w-[1180px]"} flex-col gap-7 px-4 py-5 text-[#F5F3EE] lg:px-8 lg:pb-16 lg:pt-9`}
    >
      {children}
    </main>
  );
}

export const PANEL = "rounded-[20px] border border-white/10 bg-[#131313]";
export const PRIMARY =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-cp-primary px-5 text-sm font-semibold text-cp-on-primary hover:bg-cp-primary-hover disabled:opacity-50";
export const GHOST =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/28 px-5 text-sm font-medium hover:bg-white/5 disabled:opacity-40";
