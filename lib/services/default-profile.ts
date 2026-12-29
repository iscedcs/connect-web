import { getAllConnectProfiles } from "@/lib/services/profile";

/** The card the content screens edit: the default one, or the first. */
export async function getDefaultProfile(accessToken: string) {
  const profiles = (await getAllConnectProfiles(accessToken).catch(() => null)) ?? [];
  return profiles.find((p) => (p as { is_default?: boolean }).is_default) ?? profiles[0] ?? null;
}
