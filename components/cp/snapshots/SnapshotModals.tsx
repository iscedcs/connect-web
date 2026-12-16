'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  CheckCircle2,
  Copy,
  Download,
  FileJson,
  Layers,
  Upload,
} from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import { extractArray } from '@/components/cp/funnels/funnel-constants'
import type {
  CpSnapshotImportResult,
  CpWorkspaceSnapshot,
} from '@/lib/types/cp'

interface WorkspaceOption {
  id: string
  name: string
  slug: string
}

// ─── 1. Create / Export Snapshot Modal ───────────────────────────────────────

export function CreateSnapshotModal({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: () => void
}) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setName('')
    setDescription('')
  }, [open])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      toast.error('Snapshot name is required')
      return
    }
    setSaving(true)
    try {
      await cpApi.post(URLS.snapshots.create, {
        name: name.trim(),
        description: description.trim() || undefined,
      })
      toast.success('Workspace snapshot exported')
      onOpenChange(false)
      onCreated()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to export snapshot',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Export Workspace Snapshot"
      description="Capture pipelines, tags, email templates, surveys, workflows, and funnels into a reusable agency snapshot."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
            Snapshot Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Agency Starter Kit v1"
            className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
            Description (optional)
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Includes default sales pipeline, VIP quiz, follow-up workflows, and launch funnel."
            className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white resize-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--cp-border,#222)]">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-4 py-2 rounded-lg text-xs font-medium text-[var(--cp-text-2,#AAA)] hover:bg-[var(--cp-surface-2,#1A1A1A)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold disabled:opacity-50"
          >
            {saving ? 'Exporting...' : 'Create Snapshot'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

// ─── 2. Clone / Import Saved Snapshot Modal ──────────────────────────────────

export function ImportSnapshotModal({
  open,
  onOpenChange,
  snapshot,
  currentWorkspaceId,
  onImported,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  snapshot: CpWorkspaceSnapshot | null
  currentWorkspaceId?: string
  onImported: () => void
}) {
  const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([])
  const [targetWorkspaceId, setTargetWorkspaceId] = useState('')
  const [activateWorkflows, setActivateWorkflows] = useState(false)
  const [importing, setImporting] = useState(false)
  const [result, setResult] = useState<CpSnapshotImportResult | null>(null)

  useEffect(() => {
    if (!open) return
    setResult(null)
    setActivateWorkflows(false)
    setTargetWorkspaceId(currentWorkspaceId || '')
    cpApi
      .get(URLS.workspaces.my_workspaces)
      .then((res) =>
        setWorkspaces(
          extractArray<WorkspaceOption>(res.data, ['workspaces', 'data']),
        ),
      )
      .catch(() => setWorkspaces([]))
  }, [open, currentWorkspaceId])

  async function handleImport(e: React.FormEvent) {
    e.preventDefault()
    if (!snapshot) return
    setImporting(true)
    try {
      const url = URLS.snapshots.import_one.replace('{snapshotId}', snapshot.id)
      const res = await cpApi.post<CpSnapshotImportResult>(url, {
        targetWorkspaceId: targetWorkspaceId || undefined,
        activateWorkflows,
      })
      setResult(res.data)
      toast.success('Snapshot cloned into workspace')
      onImported()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to clone snapshot',
      )
    } finally {
      setImporting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={snapshot ? `Clone "${snapshot.name}"` : 'Clone Snapshot'}
      description="Deploy this snapshot's pipelines, tags, templates, surveys, workflows, and funnels into a workspace."
    >
      {result ? (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-2">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold">
              <CheckCircle2 size={16} />
              Snapshot Applied Successfully
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
              {Object.entries(result.imported || {}).map(([key, count]) => (
                <div
                  key={key}
                  className="p-2 rounded-lg bg-black/30 border border-emerald-500/20 text-xs"
                >
                  <span className="text-[10px] text-neutral-400 uppercase block">
                    {key}
                  </span>
                  <span className="font-bold text-white">{count}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="px-4 py-2 rounded-lg bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleImport} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Target Workspace
            </label>
            {workspaces.length > 0 ? (
              <select
                value={targetWorkspaceId}
                onChange={(e) => setTargetWorkspaceId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
              >
                <option value="">-- Current Workspace --</option>
                {workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name} ({ws.slug})
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={targetWorkspaceId}
                onChange={(e) => setTargetWorkspaceId(e.target.value)}
                placeholder="Leave blank for current workspace"
                className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
              />
            )}
          </div>

          <label className="flex items-center gap-2 text-xs text-white cursor-pointer">
            <input
              type="checkbox"
              checked={activateWorkflows}
              onChange={(e) => setActivateWorkflows(e.target.checked)}
              className="rounded border-[var(--cp-border,#333)] text-[#10B981]"
            />
            Keep imported ACTIVE workflows immediately active (otherwise imported
            as DRAFT)
          </label>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--cp-border,#222)]">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="px-4 py-2 rounded-lg text-xs font-medium text-[var(--cp-text-2,#AAA)] hover:bg-[var(--cp-surface-2,#1A1A1A)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={importing}
              className="px-4 py-2 rounded-lg bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold disabled:opacity-50"
            >
              {importing ? 'Cloning...' : 'Clone Into Workspace'}
            </button>
          </div>
        </form>
      )}
    </Dialog>
  )
}

// ─── 3. Import Raw JSON Snapshot Modal ───────────────────────────────────────

export function ImportJsonSnapshotModal({
  open,
  onOpenChange,
  onImported,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onImported: () => void
}) {
  const [rawJson, setRawJson] = useState('')
  const [activateWorkflows, setActivateWorkflows] = useState(false)
  const [importing, setImporting] = useState(false)

  useEffect(() => {
    if (!open) return
    setRawJson('')
    setActivateWorkflows(false)
  }, [open])

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') setRawJson(reader.result)
    }
    reader.readAsText(file)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!rawJson.trim()) {
      toast.error('Paste snapshot JSON or upload a .json file')
      return
    }
    let parsed: unknown
    try {
      parsed = JSON.parse(rawJson)
    } catch {
      toast.error('Invalid JSON payload')
      return
    }

    // Allow users to upload either the full snapshot record ({ payload: ... }) or the raw payload itself
    const payload =
      parsed &&
      typeof parsed === 'object' &&
      'payload' in (parsed as Record<string, unknown>) &&
      typeof (parsed as { payload: unknown }).payload === 'object'
        ? (parsed as { payload: Record<string, unknown> }).payload
        : parsed

    setImporting(true)
    try {
      await cpApi.post(URLS.snapshots.import_json, {
        payload,
        activateWorkflows,
      })
      toast.success('Snapshot JSON imported into workspace')
      onOpenChange(false)
      onImported()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to import JSON snapshot',
      )
    } finally {
      setImporting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Import Snapshot JSON"
      description="Upload or paste an exported workspace snapshot JSON payload."
      className="lg:max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-[var(--cp-text-2,#AAA)]">
            Snapshot JSON Payload
          </span>
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] hover:bg-neutral-800 border border-[var(--cp-border,#222)] text-xs text-white cursor-pointer">
            <Upload size={13} className="text-[#10B981]" />
            Load .json File
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>

        <textarea
          rows={10}
          value={rawJson}
          onChange={(e) => setRawJson(e.target.value)}
          placeholder='{ "schemaVersion": 1, "pipelines": [...], "tags": [...] }'
          className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs font-mono text-white"
        />

        <label className="flex items-center gap-2 text-xs text-white cursor-pointer">
          <input
            type="checkbox"
            checked={activateWorkflows}
            onChange={(e) => setActivateWorkflows(e.target.checked)}
            className="rounded border-[var(--cp-border,#333)] text-[#10B981]"
          />
          Activate imported ACTIVE workflows immediately
        </label>

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--cp-border,#222)]">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-4 py-2 rounded-lg text-xs font-medium text-[var(--cp-text-2,#AAA)] hover:bg-[var(--cp-surface-2,#1A1A1A)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={importing}
            className="px-4 py-2 rounded-lg bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold disabled:opacity-50"
          >
            {importing ? 'Importing...' : 'Import JSON'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

// ─── 4. Inspect / Download Snapshot Detail Modal ─────────────────────────────

export function SnapshotDetailModal({
  open,
  onOpenChange,
  snapshotId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  snapshotId: string | null
}) {
  const [loading, setLoading] = useState(false)
  const [detail, setDetail] = useState<CpWorkspaceSnapshot | null>(null)

  useEffect(() => {
    if (!open || !snapshotId) return
    setLoading(true)
    setDetail(null)
    const url = URLS.snapshots.one.replace('{snapshotId}', snapshotId)
    cpApi
      .get<CpWorkspaceSnapshot>(url)
      .then((res) => setDetail(res.data))
      .catch((err: unknown) => {
        toast.error(
          err instanceof Error ? err.message : 'Failed to inspect snapshot',
        )
      })
      .finally(() => setLoading(false))
  }, [open, snapshotId])

  function handleDownload() {
    if (!detail?.payload) return
    const blob = new Blob([JSON.stringify(detail.payload, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${detail.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.snapshot.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleCopy() {
    if (!detail?.payload) return
    navigator.clipboard
      .writeText(JSON.stringify(detail.payload, null, 2))
      .then(() => toast.success('Snapshot JSON copied'))
      .catch(() => toast.error('Copy failed'))
  }

  const counts = detail?.payload
    ? [
        { label: 'Pipelines', count: detail.payload.pipelines?.length ?? 0 },
        { label: 'Tags', count: detail.payload.tags?.length ?? 0 },
        {
          label: 'Email Templates',
          count: detail.payload.emailTemplates?.length ?? 0,
        },
        { label: 'Surveys', count: detail.payload.surveys?.length ?? 0 },
        { label: 'Workflows', count: detail.payload.workflows?.length ?? 0 },
        { label: 'Funnels', count: detail.payload.funnels?.length ?? 0 },
      ]
    : []

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={detail ? detail.name : 'Snapshot Contents'}
      description="Inspect included assets or download portable JSON."
      className="lg:max-w-3xl"
    >
      {loading ? (
        <div className="h-44 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] animate-pulse" />
      ) : !detail ? (
        <p className="text-center text-xs text-[var(--cp-text-3,#888)] py-8">
          Snapshot unavailable.
        </p>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {counts.map((c) => (
              <div
                key={c.label}
                className="p-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] flex items-center justify-between"
              >
                <span className="text-xs text-[var(--cp-text-2,#AAA)] inline-flex items-center gap-1.5">
                  <Layers size={12} className="text-[#10B981]" />
                  {c.label}
                </span>
                <span className="text-sm font-bold text-white">{c.count}</span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--cp-text-2,#AAA)] inline-flex items-center gap-1.5">
              <FileJson size={14} className="text-[#10B981]" />
              JSON Preview
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
              >
                <Copy size={12} /> Copy JSON
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold"
              >
                <Download size={12} /> Download
              </button>
            </div>
          </div>

          <pre className="p-3 rounded-xl bg-black/40 border border-[var(--cp-border,#222)] text-[11px] font-mono text-neutral-300 max-h-64 overflow-auto">
            {JSON.stringify(detail.payload, null, 2)}
          </pre>
        </div>
      )}
    </Dialog>
  )
}
