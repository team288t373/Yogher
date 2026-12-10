import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin Panel — YogHer & GlowHer Leads CRM",
  description: "Protected admin portal for managing YogHer and GlowHer leads.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
