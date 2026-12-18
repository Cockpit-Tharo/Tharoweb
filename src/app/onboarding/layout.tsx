import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Choose Product & Plan | Tharo Technologies",
  description: "Select your vertical operating system and workspace plan to activate Tharo OS.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
