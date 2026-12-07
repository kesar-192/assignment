export { default } from "next-auth/middleware";

// Everything behind login. Unauthenticated visitors are sent to /signin.
export const config = {
  matcher: ["/onboarding", "/people/:path*", "/messages/:path*", "/pipeline/:path*", "/templates/:path*", "/startups/:path*", "/deactivated", "/settings/:path*"],
};
