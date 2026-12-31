import { getAuthInfo } from "@/actions/auth";
import { redirect } from "next/navigation";
import CreateProfileClient from "@/components/create-profile-client";
import { Screen } from "@/components/cardholder/page-title";

export default async function CreateProfilePage() {
  const auth = await getAuthInfo();
  if ("error" in auth || auth.isExpired) redirect("/");

  return (
    <Screen>
      <CreateProfileClient
        accessToken={auth.accessToken}
        defaultValues={{
          name: "",
          position: "",
          bio: "",
          address: "",
          profileImage: null,
          coverImage: null,
        }}
      />
    </Screen>
  );
}
