import { getAuthInfo } from "@/actions/auth";
import {
  getMyArtisanProfile,
} from "@/lib/services/artisan";
import { fetchCardInteractionStats } from "@/lib/services/card-interactions";
import { getConnectModules } from "@/lib/services/connect-modules";
import { fetchReceivedContactStats } from "@/lib/services/contact";
import { getUserDevices } from "@/lib/services/device";
import {
  getConnectProfile,
  getAllConnectProfiles,
} from "@/lib/services/profile";
import { getReferralSummary } from "@/lib/services/referral";
import { generateMetadata } from "@/lib/metadata";
import Link from "next/link";
import Image from "next/image";
import { Plus, Share2 } from "lucide-react";
import CardPreview from "@/components/dashboard/card-preview";
import { PromoTiles, WalletTile } from "@/components/dashboard/tiles";
import { Checklist, LatestActivity, StatTiles, WeekChart } from "@/components/dashboard/overview";
import AddSlugDialog from "@/components/pages/cardholder/home/add-slug-dialog";
import ProfileQuickSwitch from "@/components/pages/cardholder/home/profile-quick-switch";
import { fetchCardInteractionsByDateRange } from "@/lib/services/card-interactions";
import { fetchRecentNotifications } from "@/lib/services/notification";
import { getWalletStatus } from "@/lib/services/wallet";
import ReferralStoreCard from "@/components/pages/cardholder/home/referral-store-card";
import PlanBadge from "@/components/pages/cardholder/home/plan-badge";
import { getMySubscription } from "@/lib/services/subscription";
import { hasPlanAccess } from "@/lib/types/subscription";

export const metadata = generateMetadata({
  title: "Dashboard",
  description:
    "Manage your digital lifestyle, connect with NFC and QR codes, manage devices, and access all your LYNCON features in one place.",
  keywords: ["dashboard", "connect", "devices", "profile"],
});

export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const referralCodeParam =
    typeof resolvedSearchParams?.referralCode === "string"
      ? resolvedSearchParams.referralCode
      : typeof resolvedSearchParams?.ref === "string"
        ? resolvedSearchParams.ref
        : typeof resolvedSearchParams?.referral === "string"
          ? resolvedSearchParams.referral
          : null;

  // Stage 1: Auth + profile (must resolve first — everything else depends on these)
  const [connectProfile, authInfo] = await Promise.all([
    getConnectProfile(),
    getAuthInfo(),
  ]);
  const isAuthed = !("error" in authInfo) && !authInfo.isExpired;
  const accessToken = isAuthed ? authInfo.accessToken : null;
  const userId = isAuthed ? authInfo.user.id : null;
  const profileId = connectProfile?.id;

  // Stage 2: All remaining data in parallel (was 3 sequential stages before)
  const [
    userDevices,
    artisanProfile,
    connectModules,
    cardStats,
    contactStats,
    referralData,
    allProfiles,
    subscription,
    weekTaps,
    recentActivity,
    wallet,
  ] = await Promise.all([
    userId && accessToken
      ? getUserDevices(userId, accessToken).catch(() => [] as DeviceInterface[])
      : Promise.resolve([] as DeviceInterface[]),
    profileId ? getMyArtisanProfile(profileId) : Promise.resolve(null),
    profileId && accessToken
      ? getConnectModules(profileId, accessToken)
      : Promise.resolve(null),
    accessToken
      ? fetchCardInteractionStats({ accessToken }).catch(() => null)
      : Promise.resolve(null),
    profileId && accessToken
      ? fetchReceivedContactStats({ profileId, accessToken }).catch(() => null)
      : Promise.resolve(null),
    accessToken
      ? getReferralSummary(accessToken).catch(() => null)
      : Promise.resolve(null),
    accessToken
      ? getAllConnectProfiles(accessToken).catch(() => null)
      : Promise.resolve(null),
    accessToken ? getMySubscription(accessToken) : Promise.resolve(null),
    accessToken
      ? fetchCardInteractionsByDateRange({ accessToken, ...lastSevenDaysRange(), limit: 500 }).catch(() => null)
      : Promise.resolve(null),
    accessToken
      ? fetchRecentNotifications({ accessToken, limit: 5 }).catch(() => [])
      : Promise.resolve([]),
    accessToken ? getWalletStatus(accessToken).catch(() => null) : Promise.resolve(null),
  ]);

  const hasDevices = userDevices.length > 0;
  const firstName = !("error" in authInfo) ? authInfo.user?.firstName : null;
  const cardName = connectProfile?.name || firstName || "Your card";
  const slug = connectProfile?.slug;
  const linkCount = connectModules?.links?.links?.length ?? 0;
  const socialCount = connectModules?.socials?.socials?.length ?? 0;
  const days = countByDay(weekTaps?.cardInteractions ?? []);
  // The API only returns 3 days of history on the Free plan.
  const historyNote =
    subscription && (subscription.plan.priceMonthly === 0 || !hasPlanAccess(subscription))
      ? "The Free plan shows the last 3 days of history."
      : undefined;
  const switchProfiles = allProfiles ?? [];
  const interactions = weekTaps?.cardInteractions ?? [];
  const weekCounts = {
    total: interactions.length,
    tap: interactions.filter((i) => i.method === "TAP").length,
    scan: interactions.filter((i) => i.method === "SCAN").length,
  };

  return (
    <div className="bg-[#0B0B0B] text-[#F5F3EE]">
      {/* Phone header: logo and card switcher */}
      <header className="flex h-16 items-center justify-between border-b border-white/8 px-4 lg:hidden">
        <Image src="/assets/logo/white-transparent.png" alt="LYNCON" width={119} height={28} priority className="h-6 w-auto" />
        <div className="relative size-10">
          <span className="flex size-10 items-center justify-center rounded-full bg-white/10 text-sm font-bold">
            {cardName.charAt(0).toUpperCase()}
          </span>
          <ProfileQuickSwitch currentProfileId={profileId} profiles={switchProfiles} accessToken={accessToken || undefined} triggerSize="sm" />
        </div>
      </header>

      <div className="flex w-full flex-col gap-5 px-4 py-5 lg:gap-7 lg:px-8 lg:pt-9 lg:pb-16">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-0">
            <h1 className="text-[28px] font-bold leading-tight tracking-tight lg:text-4xl">
              {greeting()}{firstName ? `, ${firstName}` : ""}
            </h1>
            <p className="mt-2 text-base text-[#B8B5AE]">Here is how your card did this week.</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {slug ? (
              <Link href={`/profiles/${slug}/preview`} className="flex min-h-11 items-center gap-2 rounded-full bg-cp-primary px-5 text-sm font-semibold text-cp-on-primary hover:bg-cp-primary-hover">
                <Share2 className="size-4" />
                Share my card
              </Link>
            ) : (
              <AddSlugDialog />
            )}
            <Link href="/connect/links" className="flex min-h-11 items-center gap-2 rounded-full border border-white/28 px-5 text-sm font-medium hover:bg-white/5">
              <Plus className="size-4" />
              Add to my card
            </Link>
          </div>
        </div>

        <StatTiles
          stats={[
            { label: "Card views", value: cardStats?.totalInteractions ?? 0, note: `+${weekCounts.total} this week` },
            { label: "NFC taps", value: cardStats?.tapInteractions ?? 0, note: `+${weekCounts.tap} this week` },
            { label: "QR scans", value: cardStats?.scanInteractions ?? 0, note: `+${weekCounts.scan} this week` },
            { label: "Contacts received", value: contactStats?.totalContacts ?? 0, note: "All time" },
          ]}
        />

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="grid min-w-0 grid-cols-1 lg:col-span-2">
            <WeekChart days={days} note={historyNote} />
          </div>
          <CardPreview
            name={cardName}
            position={connectProfile?.position}
            photo={connectProfile?.profilePhoto}
            slug={slug}
            profileId={profileId}
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="grid min-w-0 grid-cols-1 lg:col-span-2">
            <LatestActivity items={recentActivity} />
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <Checklist
              steps={[
                { label: "Add a profile photo", href: profileId ? `/settings/account/edit/${profileId}` : "/profiles", done: !!connectProfile?.profilePhoto },
                { label: "Add 3 links", href: "/connect/links/links", done: linkCount >= 3 },
                { label: "Add a social account", href: "/connect/links/socials", done: socialCount > 0 },
                { label: "Pair your NFC card", href: "/wearables", done: hasDevices },
                { label: "Turn on wallet payments", href: "/bvn", done: wallet?.kycStatus === "BVN_VERIFIED" },
              ]}
            />
            <WalletTile wallet={wallet} />
          </div>
        </div>

        {subscription && (
          <div className="lg:hidden">
            <PlanBadge subscription={subscription} />
          </div>
        )}

        <PromoTiles isArtisan={!!artisanProfile} referralCode={referralData?.code} joined={referralData?.referralCount} />

        {/* Shows only when someone arrives with a referral code in the address. */}
        <ReferralStoreCard referralCode={referralCodeParam} />

      </div>
    </div>
  );
}

const LAGOS = "Africa/Lagos";

function greeting() {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: LAGOS }).format(new Date()));
  if (hour < 12) return "Good morning";
  return hour < 17 ? "Good afternoon" : "Good evening";
}

/** The last seven calendar days in Lagos, oldest first, as the API wants them. */
function lastSevenDaysRange() {
  const start = new Date(`${dayKey(new Date(Date.now() - 6 * 86_400_000))}T00:00:00+01:00`);
  return { startDate: start.toISOString(), endDate: new Date().toISOString() };
}

function dayKey(date: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: LAGOS }).format(date);
}

function countByDay(interactions: { createdAt: string }[]) {
  const counts = new Map<string, number>();
  for (const i of interactions) {
    const key = dayKey(new Date(i.createdAt));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(Date.now() - (6 - i) * 86_400_000);
    return {
      label: i === 6 ? "Today" : new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: LAGOS }).format(date),
      count: counts.get(dayKey(date)) ?? 0,
    };
  });
}
