import ScanRecorder from "@/components/customer/scan-recorder";
import ArtisanProfileSection from "@/components/customer/artisan-profile-section";
import FloatingDashboardButton from "@/components/customer/floating-dashboard-button";
import BackToThreadButton from "@/components/customer/back-to-thread-button";
import { fetchPublicUserEvent } from "@/lib/services/events";
import { getPublicWalletProfile } from "@/lib/services/wallet";
import { getArtisanPublicReviews } from "@/lib/services/artisan";
import { isAuthenticated } from "@/actions/auth";
import { buildConnectList } from "@/lib/public-card/build-connect-list";
import { normalizeCardStyle, resolveCardTheme } from "@/lib/public-card/theme";
import { classicDisplay, spotlightDisplay } from "./fonts";
import { ClassicHero, SpotlightHero } from "./hero";
import ActionArea from "./action-area";
import CardTabs from "./tabs";
import DesktopPanel from "./desktop-panel";

/**
 * The one public card page. A card tap (/customer/[code]) and a QR or shared
 * link (/p/[slug]) both render this; only how the profile was looked up differs.
 */
export default async function PublicCard({
  profileData,
  mode,
  id,
  isScan,
}: {
  profileData: any;
  /** "slug" = QR / shared link, "device" = card tap */
  mode: "slug" | "device";
  /** slug or card code */
  id: string;
  isScan: boolean;
}) {
  const { profile, contact } = profileData;
  const userId = profile?.userId;
  const artisan = profileData.artisan ?? null;
  const style = normalizeCardStyle(profileData.cardStyle);
  const { vars } = resolveCardTheme(profileData.config, style);
  const font = style === "spotlight" ? spotlightDisplay : classicDisplay;

  const [events, walletProfile, artisanReviews, signedIn] = await Promise.all([
    fetchPublicUserEvent(userId),
    getPublicWalletProfile(userId ?? ""),
    artisan
      ? getArtisanPublicReviews(artisan.id, 1, 10)
      : Promise.resolve({ reviews: [], total: 0, page: 1, totalPages: 0 }),
    isAuthenticated(),
  ]);

  const emails: string[] = (profileData.socials || [])
    .filter((s: any) => s.platform?.toLowerCase() === "email" || s.icon === "email")
    .map((s: any) => s.username || s.url)
    .filter(Boolean);

  const basePath = mode === "slug" ? "/p" : "/customer";
  const vcfUrl = mode === "slug" ? `/api/vcf/p/${id}` : `/api/vcf/c/${id}`;

  return (
    <main
      style={vars}
      className={`${font.variable} min-h-screen bg-[var(--c-bg)] text-[var(--c-tx)] antialiased`}
    >
      {isScan && (mode === "slug" ? <ScanRecorder slug={id} /> : <ScanRecorder deviceId={id} />)}
      <div className="mx-auto flex w-full max-w-[480px] justify-center gap-8 lg:max-w-[820px] lg:py-10">
      <div className="w-full max-w-[480px] pb-6 md:min-h-screen md:border-x md:border-[var(--c-bd)] lg:min-h-0 lg:overflow-hidden lg:rounded-[32px] lg:border">
        {style === "spotlight" ? (
          <SpotlightHero profile={profile} isArtisan={Boolean(artisan)} />
        ) : (
          <ClassicHero profile={profile} seed={id} />
        )}

        <ActionArea
          variant={style}
          themeVars={vars}
          vcfUrl={vcfUrl}
          ownerName={profile.name}
          profileId={profile.id}
          shareId={id}
          slugMode={mode === "slug"}
          profile={profile}
          contact={contact}
          links={profileData.links ?? []}
          socials={profileData.socials ?? []}
          emails={emails}
          phone={contact?.primary?.phone_number}
          wallet={walletProfile ?? null}
          canPay={Boolean(walletProfile?.canReceive && userId)}
        />

        {artisan && (
          <ArtisanProfileSection artisan={artisan} reviews={artisanReviews.reviews} profileName={profile.name} />
        )}

        <CardTabs
          variant={style}
          themeVars={vars}
          connectItems={buildConnectList(profileData)}
          events={events ?? []}
          shop={profileData.shop ?? []}
          shopStore={profileData.shopStore ?? null}
          id={id}
          basePath={basePath}
        />
      </div>
      <DesktopPanel themeVars={vars} path={`${basePath}/${id}`} />
      </div>

      {signedIn && <FloatingDashboardButton />}
      <BackToThreadButton />
    </main>
  );
}
