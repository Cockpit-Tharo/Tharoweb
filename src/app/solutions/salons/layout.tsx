import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Salon & Spa OS | Tharo.tech",
  description:
    "Run stylist calendars, WhatsApp reminders, GST billing, commissions, and staff WhatsApp self service from one calm salon system.",
  openGraph: {
    title: "Salon & Spa OS | Tharo.tech",
    description:
      "Chair schedules, advance deposits, stylist commissions, and a zero login WhatsApp bot for your team.",
  },
};

export default function SalonsSolutionLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
