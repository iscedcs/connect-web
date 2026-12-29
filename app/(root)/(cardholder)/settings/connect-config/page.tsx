import { getAuthInfo } from "@/actions/auth";
import { getConnectProfile } from "@/lib/services/profile";
import { fetchConnectConfig } from "@/lib/services/connect-config";
import ConnectConfigClient from "@/components/settings/connect-config-client";
import { generateMetadata } from "@/lib/metadata";
import PageTitle, { GHOST, PANEL, PRIMARY, Screen } from "@/components/cardholder/page-title";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getMyLimits } from "@/lib/services/subscription";

export const metadata = generateMetadata({
  title: "Look and layout",
  description:
    "Configure the display order, visibility, and theme of your LYNCON profile modules.",
  keywords: ["settings", "configuration", "connect", "modules", "theme"],
});

export default async function ConnectConfigPage() {
  const [connectProfile, authInfo] = await Promise.all([
    getConnectProfile(),
    getAuthInfo(),
  ]);

  const isAuthed = !("error" in authInfo) && !authInfo.isExpired;
  if (!isAuthed) redirect("/");

  const accessToken = authInfo.accessToken;
  const profileId = connectProfile?.id;

  if (!profileId) {
    return (
      <Screen narrow>
        <PageTitle eyebrow="Your card" title="Look and layout" />
        <div className={`${PANEL} flex flex-col items-start gap-4 p-6`}>
          <p className="text-[15px] text-[#B8B5AE]">Make a card first, then choose how it looks here.</p>
          <Link href="/settings/account/create" className={PRIMARY}>
            Make a card
          </Link>
        </div>
      </Screen>
    );
  }

  const [config, limits] = await Promise.all([
    fetchConnectConfig({ profileId, accessToken }),
    getMyLimits(accessToken),
  ]);

  return (
    <Screen narrow>
      <PageTitle
        eyebrow="Your card"
        title="Look and layout"
        text="Choose which sections show on your card, in what order, and its colours."
        actions={
          <Link href="/settings" className={GHOST}>
            Back to settings
          </Link>
        }
      />
      <ConnectConfigClient
        profileId={profileId}
        accessToken={accessToken}
        initialConfig={config}
        limits={limits}
      />
    </Screen>
  );
}
