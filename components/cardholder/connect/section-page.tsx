import { redirect } from "next/navigation";
import { getAuthInfo } from "@/actions/auth";
import Section, { type SectionName } from "@/components/cardholder/connect/sections";
import { getDefaultProfile } from "@/lib/services/default-profile";

/** One card content screen: signs in, picks the card, shows the section. */
export default async function SectionPage({ name }: { name: SectionName }) {
  const auth = await getAuthInfo();
  if ("error" in auth || auth.isExpired) redirect("/");

  const profile = await getDefaultProfile(auth.accessToken);

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-7 px-4 py-5 text-[#F5F3EE] lg:px-8 lg:pb-16 lg:pt-9">
      <Section name={name} accessToken={auth.accessToken} profileId={profile?.id} />
    </main>
  );
}
