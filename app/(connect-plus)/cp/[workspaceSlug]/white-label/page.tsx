'use client'

import { useState } from 'react'
import { Building2, Package, Palette, ShieldAlert } from 'lucide-react'
import { useCpRole } from '@/hooks/cp/useCpRole'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { CpPageHeader } from '@/components/cp/shared/CpPageHeader'
import { CpEmptyState } from '@/components/cp/shared/CpEmptyState'
import { WhiteLabelConfigPanel } from '@/components/cp/white-label/WhiteLabelConfigPanel'
import { AgencyPlansPanel } from '@/components/cp/white-label/AgencyPlansPanel'
import { ProvisionSubAccountModal } from '@/components/cp/white-label/ProvisionSubAccountModal'
import type { CpAgencyPlan } from '@/lib/types/cp'

type TabKey = 'branding' | 'plans'

export default function WhiteLabelPage() {
  const { workspaceId } = useCpWorkspaceStore()
  const { isClient, isCreator } = useCpRole()

  const [activeTab, setActiveTab] = useState<TabKey>('branding')
  const [plans, setPlans] = useState<CpAgencyPlan[]>([])
  const [provisionOpen, setProvisionOpen] = useState(false)

  if (isClient) {
    return (
      <div className="p-4 lg:p-8 max-w-4xl mx-auto">
        <CpEmptyState
          icon={<ShieldAlert size={28} />}
          title="Staff Access Required"
          description="White-label SaaS branding and agency reselling settings are unavailable to client accounts."
        />
      </div>
    )
  }

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto space-y-5">
      <CpPageHeader
        title="White-Label SaaS & Reselling"
        subtitle="Customize agency branding, custom app/mailer DNS, SaaS reseller tiers, and client sub-accounts."
        rightAction={
          isCreator && (
            <button
              type="button"
              onClick={() => setProvisionOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] hover:opacity-90 text-xs font-semibold text-white"
            >
              <Building2 size={14} /> Provision Sub-Account
            </button>
          )
        }
      />

      <div className="flex items-center gap-1.5 border-b border-[var(--cp-border,#222)] pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('branding')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold ${
            activeTab === 'branding'
              ? 'bg-[var(--cp-primary,#10B981)]/15 text-[#10B981] border border-[var(--cp-primary,#10B981)]/30'
              : 'text-[var(--cp-text-2,#999)] hover:text-white hover:bg-[var(--cp-surface-2,#1A1A1A)]'
          }`}
        >
          <Palette size={14} /> Branding &amp; DNS
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('plans')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold ${
            activeTab === 'plans'
              ? 'bg-[var(--cp-primary,#10B981)]/15 text-[#10B981] border border-[var(--cp-primary,#10B981)]/30'
              : 'text-[var(--cp-text-2,#999)] hover:text-white hover:bg-[var(--cp-surface-2,#1A1A1A)]'
          }`}
        >
          <Package size={14} /> Agency Reseller Plans
        </button>
      </div>

      {activeTab === 'branding' ? (
        <WhiteLabelConfigPanel
          workspaceId={workspaceId}
          isCreator={isCreator}
        />
      ) : (
        <AgencyPlansPanel
          workspaceId={workspaceId}
          isCreator={isCreator}
          onPlansLoaded={setPlans}
        />
      )}

      <ProvisionSubAccountModal
        open={provisionOpen}
        onOpenChange={setProvisionOpen}
        plans={plans}
      />
    </div>
  )
}
