import { redirect } from "next/navigation";
import { getAuthInfo } from "@/actions/auth";
import ContentHeader from "@/components/cardholder/connect/content-header";
import ShopPage from "@/components/cardholder/connect/shop/shop-page";
import { getDefaultProfile } from "@/lib/services/default-profile";

export const dynamic = "force-dynamic";

export default async function ShopContentPage() {
  const auth = await getAuthInfo();
  if ("error" in auth || auth.isExpired) redirect("/");

  const profile = await getDefaultProfile(auth.accessToken);

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-7 px-4 py-5 text-[#F5F3EE] lg:px-8 lg:pb-16 lg:pt-9">
      <ContentHeader title="Shop" text="Products from your LYDYA store, shown on your card." />
      <div className="w-full max-w-[720px]">
        <ShopPage accessToken={auth.accessToken} profileId={profile?.id} isAuthed />
      </div>
    </main>
  );
}
