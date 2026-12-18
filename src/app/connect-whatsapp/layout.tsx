import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Connect WhatsApp via Meta Embedded Signup | Tharo Technologies",
  description:
    "Connect your official WhatsApp Business number or WhatsApp Business App Coexistence channel directly to your Tharo OS workspace.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ConnectWhatsAppLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
