import { getAuthInfo } from "@/actions/auth";
import ProfileList from "@/components/settings/account/profile-list";
import { BASE_URLS, URLS } from "@/lib/const";
import { generateMetadata } from "@/lib/metadata";
import { getDeviceBindings } from "@/lib/services/device-profile";
import { getMyLimits, getMySubscription } from "@/lib/services/subscription";
import { getMyTag } from "@/lib/services/tag";
import { redirect } from "next/navigation";

export const metadata = generateMetadata({
  title: "My cards",
  description:
    "Manage your public contact card profiles. Create, edit, and organize multiple profiles for different purposes.",
  keywords: ["profiles", "manage", "contact cards", "digital business card"],
});

export default async function ProfilesPage() {
  const auth = await getAuthInfo();

  if ("error" in auth || auth.isExpired) {
    redirect("/");
  }

  const accessToken = auth.accessToken;

  const [res, limits, subscription, tag, bindingsData] = await Promise.all([
    fetch(`${BASE_URLS.CONNECT_API}${URLS.multi_profile.all}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    }),
    getMyLimits(accessToken),
    getMySubscription(accessToken),
    getMyTag(accessToken),
    getDeviceBindings(accessToken),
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
        bindings={bindingsData?.bindings}
      />
    </main>
  );
}
