'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useSearchParams } from 'next/navigation'
import {
  Activity,
  BookOpen,
  Bot,
  PhoneCall,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'
import { useCpRole } from '@/hooks/cp/useCpRole'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { CpPageHeader } from '@/components/cp/shared/CpPageHeader'
import { CpEmptyState } from '@/components/cp/shared/CpEmptyState'
import { AiConfigPanel } from '@/components/cp/ai/AiConfigPanel'
import { KnowledgeBasePanel } from '@/components/cp/ai/KnowledgeBasePanel'
import {
  ContentAiModal,
  ContentAiStudio,
} from '@/components/cp/ai/ContentAiModal'
import { AiLogsPanel } from '@/components/cp/ai/AiLogsPanel'

type AiTab = 'config' | 'knowledge' | 'content' | 'logs'

function AiEmployeesPageInner() {
  const params = useParams()
  const searchParams = useSearchParams()
  const slug = (params?.workspaceSlug || params?.slug || '') as string
  const { workspaceId } = useCpWorkspaceStore()
  const { isClient, isCreator, canManageStaff } = useCpRole()

  const initialTab = searchParams.get('tab') as AiTab | null
  const [activeTab, setActiveTab] = useState<AiTab>(
    initialTab && ['config', 'knowledge', 'content', 'logs'].includes(initialTab)
      ? initialTab
      : 'config',
  )
  const [quickContentOpen, setQuickContentOpen] = useState(false)

  useEffect(() => {
    const tabParam = searchParams.get('tab') as AiTab | null
    if (
      tabParam &&
      ['config', 'knowledge', 'content', 'logs'].includes(tabParam)
    ) {
      setActiveTab(tabParam)
    }
  }, [searchParams])

  if (isClient) {
    return (
      <div className="p-4 lg:p-8 max-w-4xl mx-auto">
        <CpEmptyState
          icon={<ShieldAlert size={28} />}
          title="Staff Access Required"
          description="AI Employees, BYOK provider keys, and Voice AI reception are reserved for workspace staff and administrators."
        />
      </div>
    )
  }

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto space-y-5">
      <CpPageHeader
        title="AI Employees & Hybrid BYOK"
        subtitle="Configure Conversation AI, Content AI, FAQ Knowledge Base, and optional Bring-Your-Own-Key LLM providers."
        rightAction={
          <div className="flex items-center gap-2">
            <Link
              href={`/cp/${slug}/ai/voice`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--cp-surface,#141414)] hover:bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs font-semibold text-[var(--cp-text-1,#FFF)]"
            >
              <PhoneCall size={14} className="text-[#10B981]" />
              Voice AI Reception
            </Link>
            <button
              type="button"
              onClick={() => setQuickContentOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] hover:opacity-90 text-xs font-semibold text-white"
            >
              <Sparkles size={14} /> Quick Content AI
            </button>
          </div>
        }
      />

      {/* Tabs */}
      <div className="flex items-center gap-1.5 border-b border-[var(--cp-border,#222)] overflow-x-auto pb-2">
        {(
          [
            { id: 'config', label: 'Agent & BYOK', icon: Bot },
            { id: 'knowledge', label: 'Knowledge Base', icon: BookOpen },
            { id: 'content', label: 'Content AI', icon: Sparkles },
            { id: 'logs', label: 'Generation Logs', icon: Activity },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon
          const selected = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                selected
                  ? 'bg-[var(--cp-primary,#10B981)]/15 text-[#10B981] border border-[var(--cp-primary,#10B981)]/30'
                  : 'text-[var(--cp-text-2,#999)] hover:text-white hover:bg-[var(--cp-surface-2,#1A1A1A)]'
              }`}
            >
              <Icon size={14} />
              {tab.label}
            </button>
          )
        })}
      </div>

      {activeTab === 'config' && (
        <AiConfigPanel
          workspaceId={workspaceId}
          canManage={canManageStaff}
          isCreator={isCreator}
        />
      )}

      {activeTab === 'knowledge' && (
        <KnowledgeBasePanel
          workspaceId={workspaceId}
          canManage={canManageStaff}
        />
      )}

      {activeTab === 'content' && (
        <ContentAiStudio onOpenSettings={() => setActiveTab('config')} />
      )}

      {activeTab === 'logs' && <AiLogsPanel workspaceId={workspaceId} />}

      <ContentAiModal
        open={quickContentOpen}
        onOpenChange={setQuickContentOpen}
        onOpenSettings={() => {
          setQuickContentOpen(false)
          setActiveTab('config')
        }}
      />
    </div>
  )
}

export default function AiEmployeesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 max-w-7xl mx-auto">
          <div className="h-44 rounded-2xl bg-[var(--cp-surface,#141414)] animate-pulse" />
        </div>
      }
    >
      <AiEmployeesPageInner />
    </Suspense>
  )
}
