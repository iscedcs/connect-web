import { PublicProposalSigner } from '@/components/cp/proposals/PublicProposalSigner'

export default async function PublicProposalAltPage({
  params,
}: {
  params: Promise<{ shareToken: string }>
}) {
  const { shareToken } = await params
  return <PublicProposalSigner shareToken={shareToken} />
}
