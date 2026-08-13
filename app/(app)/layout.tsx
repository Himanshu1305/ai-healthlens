// app/(app)/layout.tsx
// Auth shell layout — minimal for now. The root layout provides SiteHeader +
// SiteFooter; this is the hook point for app-specific chrome (breadcrumbs, app
// nav) later. Kept as a pass-through so it does not force dynamic rendering.
export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
