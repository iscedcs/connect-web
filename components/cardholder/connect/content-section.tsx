"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ChevronDown, GripVertical, Pencil, Plus, RotateCcw, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import ContentHeader from "@/components/cardholder/connect/content-header";
import LinkListSkeleton from "@/components/shared/skeleton/link-list-skeleton";

export type Raw = any;
export type Values = Record<string, string>;

export interface FieldSpec {
  name: string;
  label: string;
  placeholder?: string;
  hint?: string;
  /** A "picture" keeps the current address as its value and offers a new image. */
  type?: "text" | "url" | "select" | "file" | "picture" | "readonly";
  options?: { value: string; label: string }[];
  /** Only asked when adding, or only when editing. */
  only?: "add" | "edit";
}

export interface FormSpec {
  fields: FieldSpec[];
  values: (item: Raw | null) => Values;
  /** Values that follow from another one, such as a provider from an address. */
  change?: (name: string, values: Values, touched: Set<string>, item: Raw | null) => Values;
  autofill?: (values: Values) => Promise<Values>;
  /** The request body, or a message saying what is missing. */
  body: (values: Values, ctx: { item: Raw | null; count: number; visible: boolean; file: File | null; profileId: string }) => Promise<Raw | string> | Raw | string;
}

export interface SectionConfig {
  title: string;
  text: string;
  one: string;
  many: string;
  addLabel: string;
  listKey: string;
  paths: { all: string; add?: string; update?: string; delete: string; restore: string; visible: string; showAll: string; reorder?: string; destroy?: string };
  row: (item: Raw) => { title: string; sub: string; href?: string; open?: string; icon: ReactNode; badge?: string; note?: string };
  /** A starred choice, such as the primary number or the featured video. */
  star?: { path: string; active: (item: Raw) => boolean; label: string; done: string; toggles?: boolean };
  /** Something else the API changed along the way, from its answer, in words for the person. */
  alsoChanged?: (data: Raw) => string | undefined;
  form?: FormSpec;
  /** For sections with their own editor. */
  editor?: (props: { item: Raw | null; profileId: string; accessToken: string; onClose: () => void; onSaved: () => Promise<void> }) => ReactNode;
  filters?: { id: string; label: string; test: (item: Raw) => boolean }[];
}

const PANEL = "rounded-[20px] border border-white/10 bg-[#131313]";
const PRIMARY = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-cp-primary px-5 text-sm font-semibold text-cp-on-primary hover:bg-cp-primary-hover disabled:opacity-60";
const GHOST = "inline-flex min-h-9 items-center justify-center gap-2 rounded-full border border-white/28 px-3.5 text-[13px] font-medium hover:bg-white/5 disabled:opacity-50";
const ICON = "inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-white/28 hover:bg-white/5 disabled:opacity-50";
const INPUT = "h-11 w-full rounded-xl border border-white/14 bg-[#0B0B0B] px-3.5 text-[15px] font-normal outline-none placeholder:text-[#6B6B6B] focus:border-cp-primary read-only:text-[#9A9A9A]";

/** The API only takes https addresses, so add the scheme people leave off. */
export function toHttps(value: string) {
  const url = value.trim().replace(/^http:\/\//i, "");
  if (!url) return "";
  return /^https:\/\//i.test(url) ? url : `https://${url}`;
}

export const bareUrl = (url: string) => (url ?? "").replace(/^https?:\/\//i, "");

const isVisible = (item: Raw) => item.is_visible !== false;

export default function ContentSection({ config, accessToken, profileId }: { config: SectionConfig; accessToken: string; profileId?: string }) {
  const { paths, form } = config;
  const [items, setItems] = useState<Raw[]>([]);
  const [loading, setLoading] = useState(Boolean(profileId));
  const [busy, setBusy] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [filter, setFilter] = useState("all");

  const [editing, setEditing] = useState<Raw | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [values, setValues] = useState<Values>(() => form?.values(null) ?? {});
  const [visible, setVisible] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const touched = useRef(new Set<string>());
  const formRef = useRef<HTMLFormElement>(null);

  const test = config.filters?.find((f) => f.id === filter)?.test ?? (() => true);
  const active = items.filter((i) => !i.deletedAt && test(i));
  const deleted = items.filter((i) => i.deletedAt && test(i));

  const endpoint = useCallback(
    (path: string, id = "") =>
      `${process.env.NEXT_PUBLIC_CONNECT_API_URL}${path.replace("{profileId}", profileId ?? "").replace("{id}", id)}`,
    [profileId],
  );

  const load = useCallback(async () => {
    if (!profileId) return;
    try {
      const res = await fetch(`${endpoint(paths.all)}?page=1&per_page=100&include_deleted=true`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      });
      const json = await res.json();
      setItems(json?.data?.[config.listKey] ?? []);
    } catch {
      toast.error(`Could not load your ${config.many}`);
    } finally {
      setLoading(false);
    }
  }, [accessToken, endpoint, profileId, paths.all, config.listKey, config.many]);

  useEffect(() => {
    load();
  }, [load]);

  /** One write to the API, then a fresh list. */
  async function send(url: string, method: "POST" | "PATCH" | "DELETE", body?: unknown, done?: string) {
    setBusy(true);
    try {
      const res = await fetch(url, {
        method,
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const json = await res.json().catch(() => null);
      // This API can answer 200 with success: false.
      if (!res.ok || json?.success === false) {
        const message = json?.message;
        toast.error(Array.isArray(message) ? message[0] : message || "That did not work");
        return false;
      }
      if (done) toast.success(done);
      // The id replaces the last one, so deleting several items leaves only the latest news.
      const also = config.alsoChanged?.(json?.data);
      if (also) toast.info(also, { id: "also-changed" });
      return true;
    } catch {
      toast.error("That did not work");
      return false;
    } finally {
      await load();
      setBusy(false);
    }
  }

  function resetForm() {
    setEditing(null);
    setValues(form?.values(null) ?? {});
    setVisible(true);
    setFile(null);
    setFileKey((k) => k + 1);
    touched.current.clear();
  }

  function focusForm() {
    // Wait for the fields an edit adds or removes before moving to them.
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      formRef.current?.querySelector<HTMLElement>("input:not([readonly]), select")?.focus({ preventScroll: true });
    });
  }

  function add() {
    if (config.editor) {
      setEditing(null);
      setEditorOpen(true);
      return;
    }
    resetForm();
    focusForm();
  }

  function edit(item: Raw) {
    setEditing(item);
    if (config.editor) {
      setEditorOpen(true);
      return;
    }
    touched.current.clear();
    setValues(form!.values(item));
    setVisible(isVisible(item));
    setFile(null);
    focusForm();
  }

  async function change(name: string, value: string) {
    touched.current.add(name);
    const next = { ...values, [name]: value };
    const derived = { ...next, ...form?.change?.(name, next, touched.current, editing) };
    setValues(derived);
    if (name === "url" && form?.autofill) {
      const found = await form.autofill(derived).catch(() => ({}) as Values);
      setValues((current) => {
        // Never overwrite something typed in the meantime.
        const fill = Object.entries(found).filter(([key]) => current.url === derived.url && !touched.current.has(key) && !current[key]);
        return { ...current, ...Object.fromEntries(fill) };
      });
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const body = await form.body(values, { item: editing, count: items.filter((i) => !i.deletedAt).length, visible, file, profileId: profileId! });
      if (typeof body === "string") {
        toast.error(body);
        return;
      }
      const ok = editing
        ? await send(endpoint(paths.update!, editing.id), "PATCH", body, "Saved")
        : await send(endpoint(paths.add!), "POST", body, "Added");
      if (ok) resetForm();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "That did not work");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    const ok = await send(endpoint(paths.delete, id), "PATCH", undefined, "Deleted. You can restore it below.");
    if (ok && id === editing?.id) resetForm();
  }

  async function removeSelected() {
    for (const id of selected) {
      if (!(await send(endpoint(paths.delete, id), "PATCH"))) break;
    }
    setSelected([]);
    setSelecting(false);
  }

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function reorder({ active: dragged, over }: DragEndEvent) {
    if (!over || dragged.id === over.id) return;
    const next = arrayMove(
      active,
      active.findIndex((i) => i.id === dragged.id),
      active.findIndex((i) => i.id === over.id),
    );
    setItems([...next, ...items.filter((i) => i.deletedAt)]);
    send(endpoint(paths.reorder!), "PATCH", { order: next.map((i) => i.id) }, "Order saved");
  }

  const rows = active.map((item) => (
    <Row
      key={item.id}
      config={config}
      item={item}
      busy={busy}
      selecting={selecting}
      selected={selected.includes(item.id)}
      onSelect={() => setSelected((s) => (s.includes(item.id) ? s.filter((x) => x !== item.id) : [...s, item.id]))}
      onToggle={(value) => send(endpoint(paths.visible, item.id), "PATCH", { is_visible: value })}
      onStar={() => send(endpoint(config.star!.path, item.id), "PATCH", undefined, config.star!.done)}
      onEdit={() => edit(item)}
      onDelete={() => remove(item.id)}
    />
  ));

  return (
    <>
      <ContentHeader
        title={config.title}
        text={config.text}
        actions={
          profileId && (
            <button type="button" className={PRIMARY} onClick={add}>
              <Plus className="size-4" />
              {config.addLabel}
            </button>
          )
        }
      />

      {!profileId ? (
        <p className={`${PANEL} p-6 text-[#B8B5AE]`}>Make a card first, then add to it.</p>
      ) : (
        <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            {config.filters && (
              <div className="flex flex-wrap gap-1.5">
                {[{ id: "all", label: "All" }, ...config.filters].map((f) => (
                  <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)} className={`${GHOST} aria-pressed:border-transparent aria-pressed:bg-cp-primary/15 aria-pressed:text-cp-primary`}>
                    {f.label}
                  </button>
                ))}
              </div>
            )}

            <section className={`${PANEL} px-4 py-2 sm:px-6`}>
              <div className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="font-semibold">{active.length} on this card</span>
                {active.length > 0 && (
                  <span className="flex flex-wrap gap-1.5">
                    {selecting && (
                      <button type="button" className={GHOST} disabled={busy || !selected.length} onClick={removeSelected}>
                        <Trash2 className="size-3.5" />
                        Delete {selected.length || ""}
                      </button>
                    )}
                    {active.some((i) => !isVisible(i)) && (
                      <button
                        type="button"
                        className={GHOST}
                        disabled={busy}
                        onClick={() => send(endpoint(paths.showAll), "PATCH", { ids: active.map((i) => i.id), is_visible: true }, "All shown")}
                      >
                        Show all
                      </button>
                    )}
                    <button type="button" className={GHOST} onClick={() => { setSelecting((v) => !v); setSelected([]); }}>
                      {selecting ? "Cancel" : "Select"}
                    </button>
                  </span>
                )}
              </div>

              {loading ? (
                <LinkListSkeleton />
              ) : active.length === 0 ? (
                <p className="border-t border-white/8 py-10 text-center text-[#9A9A9A]">No {config.many} yet. Add your first one.</p>
              ) : paths.reorder ? (
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={reorder}>
                  <SortableContext items={active.map((i) => i.id)} strategy={verticalListSortingStrategy}>
                    {rows}
                  </SortableContext>
                </DndContext>
              ) : (
                rows
              )}
            </section>

            {deleted.length > 0 && (
              <details className={`${PANEL} group px-4 py-4 sm:px-6`}>
                <summary className="flex cursor-pointer list-none justify-between font-semibold">
                  Recently deleted ({deleted.length})
                  <ChevronDown className="size-5 group-open:rotate-180" />
                </summary>
                <div className="mt-2.5">
                  {deleted.map((item) => {
                    const row = config.row(item);
                    return (
                      <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-white/8 py-3">
                        <span className="flex min-w-[140px] flex-1 flex-col gap-0.5">
                          <span className="truncate">{row.title}</span>
                          <span className="truncate text-[13px] text-[#9A9A9A]">
                            Deleted {new Date(item.deletedAt).toLocaleDateString("en-NG", { day: "numeric", month: "short", timeZone: "Africa/Lagos" })}
                          </span>
                        </span>
                        <span className="flex gap-1.5">
                          <button type="button" className={GHOST} disabled={busy} onClick={() => send(endpoint(paths.restore, item.id), "PATCH", undefined, "Restored")}>
                            <RotateCcw className="size-3.5" />
                            Restore
                          </button>
                          {paths.destroy && (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <button type="button" className={GHOST} disabled={busy}>Delete for good</button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete {row.title} for good?</AlertDialogTitle>
                                  <AlertDialogDescription>You cannot get it back.</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Keep it</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => send(endpoint(paths.destroy!, item.id), "DELETE", undefined, "Deleted for good")}>Delete</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </details>
            )}
          </div>

          {form && (
            <form ref={formRef} onSubmit={save} className={`${PANEL} flex flex-col gap-4 p-6 xl:sticky xl:top-[88px] xl:w-[340px] xl:shrink-0`}>
              <h2 className="text-lg font-bold">{editing ? `Edit ${config.one}` : config.addLabel}</h2>
              {form.fields
                .filter((f) => !f.only || f.only === (editing ? "edit" : "add"))
                .map((field) => (
                  <label key={field.name} className="flex flex-col gap-2 text-sm font-medium">
                    {field.label}
                    {field.type === "select" ? (
                      <select className={INPUT} value={values[field.name] ?? ""} onChange={(e) => change(field.name, e.target.value)}>
                        {field.options!.map((o) => (
                          <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                      </select>
                    ) : field.type === "picture" ? (
                      <>
                        {values[field.name] && !file && (
                          <span className="flex items-center gap-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={values[field.name]} alt="" className="size-12 rounded-xl object-cover" />
                            <button type="button" className={GHOST} onClick={() => change(field.name, "")}>Remove</button>
                          </span>
                        )}
                        <input
                          key={fileKey}
                          type="file"
                          accept="image/jpeg,image/png,image/gif,image/webp"
                          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                          className="text-sm font-normal file:mr-3 file:min-h-9 file:rounded-full file:border file:border-white/28 file:bg-transparent file:px-3.5 file:text-[13px] file:font-medium file:text-[#F5F3EE]"
                        />
                      </>
                    ) : field.type === "file" ? (
                      <input
                        key={fileKey}
                        type="file"
                        accept="image/jpeg,image/png,image/gif,image/webp,application/pdf"
                        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                        className="text-sm font-normal file:mr-3 file:min-h-9 file:rounded-full file:border file:border-white/28 file:bg-transparent file:px-3.5 file:text-[13px] file:font-medium file:text-[#F5F3EE]"
                      />
                    ) : (
                      <input
                        className={INPUT}
                        value={values[field.name] ?? ""}
                        readOnly={field.type === "readonly"}
                        onChange={(e) => change(field.name, e.target.value)}
                        placeholder={field.placeholder}
                        inputMode={field.type === "url" ? "url" : undefined}
                        autoCapitalize={field.type === "url" ? "none" : undefined}
                      />
                    )}
                    {field.hint && <span className="text-[13px] font-normal text-[#9A9A9A]">{field.hint}</span>}
                  </label>
                ))}
              <label className="flex items-center justify-between text-sm">
                Show on my card
                <Switch checked={visible} onCheckedChange={setVisible} className="data-[state=checked]:bg-cp-primary" />
              </label>
              <div className="flex gap-2">
                <button type="submit" className={PRIMARY} disabled={busy || saving}>
                  {saving ? "Saving..." : "Save"}
                </button>
                <button type="button" className={`${GHOST} min-h-11 px-5`} onClick={resetForm}>
                  {editing ? "Cancel" : "Clear"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {config.editor && editorOpen && profileId &&
        config.editor({ item: editing, profileId, accessToken, onClose: () => setEditorOpen(false), onSaved: load })}
    </>
  );
}

function Row({
  config, item, busy, selecting, selected, onSelect, onToggle, onStar, onEdit, onDelete,
}: {
  config: SectionConfig;
  item: Raw;
  busy: boolean;
  selecting: boolean;
  selected: boolean;
  onSelect: () => void;
  onToggle: (value: boolean) => void;
  onStar: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const sortable = Boolean(config.paths.reorder);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id, disabled: !sortable });
  const row = config.row(item);
  const shown = isVisible(item);
  const starred = config.star?.active(item);

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex flex-wrap items-center gap-x-3.5 gap-y-2 border-t border-white/8 py-3.5 ${isDragging ? "relative z-10 bg-[#1A1A1A]" : ""}`}
    >
      {selecting ? (
        <input type="checkbox" checked={selected} onChange={onSelect} aria-label={`Select ${row.title}`} className="size-4 accent-[#38BDF8]" />
      ) : (
        sortable && (
          <button type="button" {...attributes} {...listeners} aria-label={`Move ${row.title}`} className="cursor-grab touch-none text-[#6B6B6B]">
            <GripVertical className="size-4" />
          </button>
        )
      )}
      <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/6 text-cp-primary">{row.icon}</span>
      <span className="flex min-w-[140px] flex-1 flex-col gap-0.5">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate font-semibold">{row.title}</span>
          {row.badge && <span className="shrink-0 rounded-full bg-cp-primary/15 px-2 text-xs font-semibold text-cp-primary">{row.badge}</span>}
        </span>
        {row.href ? (
          <a href={row.href} target="_blank" rel="noreferrer" className="truncate text-[13px] text-[#9A9A9A] hover:underline">{row.sub}</a>
        ) : (
          <span className="truncate text-[13px] text-[#9A9A9A]">{row.sub}</span>
        )}
        {row.note && <span className="text-[13px] text-cp-primary">{row.note}</span>}
      </span>
      <span className="ml-auto flex items-center gap-2.5">
        <span className={`w-12 text-right text-[13px] ${shown ? "text-[#9A9A9A]" : "text-[#6B6B6B]"}`}>{shown ? "Shown" : "Hidden"}</span>
        <Switch checked={shown} disabled={busy} onCheckedChange={onToggle} aria-label={`Show ${row.title} on card`} className="data-[state=checked]:bg-cp-primary" />
        {config.star && (
          <button type="button" className={ICON} disabled={busy || (starred && !config.star.toggles)} onClick={onStar} aria-pressed={starred} aria-label={config.star.label} title={config.star.label}>
            <Star className={`size-3.5 ${starred ? "fill-cp-primary text-cp-primary" : ""}`} />
          </button>
        )}
        <button type="button" className={ICON} onClick={onEdit} aria-label={`Edit ${row.title}`}>
          <Pencil className="size-3.5" />
        </button>
        <button type="button" className={ICON} disabled={busy} onClick={onDelete} aria-label={`Delete ${row.title}`}>
          <Trash2 className="size-3.5" />
        </button>
      </span>
    </div>
  );
}
