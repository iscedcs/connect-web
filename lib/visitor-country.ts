/**
 * The visitor's two-letter country, as Vercel works it out from the request.
 * Null when not on Vercel. The IP address itself is never passed on.
 */
export function visitorCountry(headers: { get(name: string): string | null }) {
  const country = headers.get('x-vercel-ip-country');
  return country && /^[A-Z]{2}$/.test(country) ? country : null;
}
