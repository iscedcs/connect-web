import { getAuthInfo } from "@/actions/auth";
import ProfileList from "@/components/settings/account/profile-list";
import { BASE_URLS, URLS } from "@/lib/const";
import { generateMetadata } from "@/lib/metadata";
import { getMyLimits, getMySubscription } from "@/lib/services/subscription";
import { redirect } from "next/navigation";

export const metadata = generateMetadata({
  title: "My cards",
  description:
    "Manage your public contact card profiles. Create, edit, and organize multiple profiles for different purposes.",
  keywords: ["profiles", "manage", "contact cards", "digital business card"],
});

/** The owner's ISCE tag. A failed call only hides the tag panel's handle. */
async function fetchTag(accessToken: string): Promise<string | null> {
  const res = await fetch(`${process.env.AUTH_API_URL}/user/me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  }).catch(() => null);
  const me = res?.ok ? await res.json().catch(() => null) : null;
  return me?.data?.username ?? null;
}

export default async function ProfilesPage() {
  const auth = await getAuthInfo();

  if ("error" in auth || auth.isExpired) {
    redirect("/");
  }

  const accessToken = auth.accessToken;

  const [res, limits, subscription, tag] = await Promise.all([
    fetch(`${BASE_URLS.CONNECT_API}${URLS.multi_profile.all}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    }),
    getMyLimits(accessToken),
    getMySubscription(accessToken),
    fetchTag(accessToken),
  ]);

  const json = await res.json();
  const profiles = json?.data?.profiles ?? [];

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-7 px-4 py-5 text-[#F5F3EE] lg:px-8 lg:pb-16 lg:pt-9">
      <ProfileList
        profiles={profiles}
        accessToken={accessToken}
        cardLimit={limits?.profiles}
        planName={subscription?.plan.name}
        tag={tag}
      />
    </main>
  );
}
