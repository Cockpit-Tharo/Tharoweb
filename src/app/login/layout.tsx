import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In | Tharo Technologies",
  description:
    "Sign in to manage your Tharo OS workspaces, complete onboarding, or connect your WhatsApp Business number.",
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
