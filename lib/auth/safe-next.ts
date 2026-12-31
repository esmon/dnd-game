// Resolve a user-supplied `next` param to a URL on our own origin.
// Anything that isn't a same-origin path falls back to the home page,
// so a crafted sign-in link can't send the player to another site.
export function safeNextUrl(next: string | null, origin: string): URL {
  const home = new URL("/", origin);
  if (!next || !next.startsWith("/")) return home;
  try {
    // The URL parser resolves "//host" and "/\host" to another origin,
    // which the comparison below rejects.
    const url = new URL(next, origin);
    return url.origin === home.origin ? url : home;
  } catch {
    return home;
  }
}
