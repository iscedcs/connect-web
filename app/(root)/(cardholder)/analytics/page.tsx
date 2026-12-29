import { getAuthInfo } from "@/actions/auth";
import AnalyticsScreen from "@/components/cardholder/analytics/analytics-screen";
import { generateMetadata } from "@/lib/metadata";
import { getConnectProfile } from "@/lib/services/profile";
import { getMyLimits } from "@/lib/services/subscription";
import { isUnlimited } from "@/lib/types/subscription";

export const metadata = generateMetadata({
  title: "Analytics",
  description: "See how people tap, scan and open your LYNCON cards.",
  keywords: ["analytics", "card", "taps", "scans"],
});

export default async function AnalyticsPage() {
  const [authInfo, connectProfile] = await Promise.all([
    getAuthInfo(),
    getConnectProfile(),
  ]);

  if ("error" in authInfo || authInfo.isExpired) {
    return <div className="text-white p-6">Redirecting to login...</div>;
  }

  // Unknown limits only hide the note; the API still applies them.
  const limits = await getMyLimits(authInfo.accessToken);

  return (
    <AnalyticsScreen
      accessToken={authInfo.accessToken}
      profileId={connectProfile?.id}
      historyDays={
        !limits
          ? undefined
          : isUnlimited(limits.analyticsHistoryDays)
            ? null
            : (limits.analyticsHistoryDays as number)
      }
    />
  );
}
