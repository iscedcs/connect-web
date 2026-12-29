/**
 * These routes don't require authentication
 * @type {string[]}
 */
export const publicRoutes = [
	'/',
	'/customer',
	'/p',
	'/r',
	'/terms',
	'/privacy',
	'/support',
	'/card/connect',
	'/onboarding',
	'/artisans',
];

/**
 * Protected routes that require authentication
 * @type {string[]}
 */
export const protectedRoutes = [
  "/dashboard",
  "/bvn",
  "/connect",
  "/content",
  "/devices",
  "/otp",
  "/profiles",
  "/device",
  "/settings",
  "/wallet",
  "/wearables",
  "/notifications",
  "/analytics",
  "/manage-account",
  "/referral",
  "/cp",
];
