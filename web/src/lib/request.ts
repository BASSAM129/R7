export function getPublicOrigin(request: Request) {
  const rawHost = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!rawHost) return new URL(request.url).origin;

  const host = rawHost.split(",")[0]?.trim();
  if (!host) return new URL(request.url).origin;

  const rawProto = request.headers.get("x-forwarded-proto") ?? request.headers.get("x-forwarded-protocol");
  const proto = rawProto?.split(",")[0]?.trim() || "https";

  return `${proto}://${host}`;
}
