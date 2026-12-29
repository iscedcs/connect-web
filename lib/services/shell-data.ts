import { getAuthInfo } from "@/actions/auth";
import { getAllConnectProfiles } from "@/lib/services/profile";
import { getMySubscription } from "@/lib/services/subscription";
import { planSummary, type MySubscription } from "@/lib/types/subscription";

export interface ShellProfile {
  id: string;
  name?: string | null;
  position?: string | null;
  profilePhoto?: string | null;
  slug?: string | null;
  is_default?: boolean;
}

export interface ShellData {
  user: UserInfo | null;
  accessToken?: string;
  profiles: ShellProfile[];
  plan: { summary: string; free: boolean } | null;
}

/** What the menu and header need. Every part is optional: a failed call only hides it. */
export async function getShellData(): Promise<ShellData> {
  const auth = await getAuthInfo();
  if ("error" in auth || auth.isExpired) {
    return { user: "error" in auth ? null : auth.user, profiles: [], plan: null };
  }
  const [profiles, subscription] = await Promise.all([
    getAllConnectProfiles(auth.accessToken).catch(() => null),
    getMySubscription(auth.accessToken).catch(() => null as MySubscription | null),
  ]);
  return {
    user: auth.user,
    accessToken: auth.accessToken,
    profiles: (profiles ?? []) as ShellProfile[],
    plan: subscription
      ? { summary: planSummary(subscription), free: subscription.plan.priceMonthly === 0 }
      : null,
  };
}
