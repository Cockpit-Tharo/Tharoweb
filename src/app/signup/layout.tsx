import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create Account | Tharo Technologies",
  description:
    "Create your Tharo Technologies account to choose your industry system, activate your workspace, and connect WhatsApp via Meta Embedded Signup.",
};

export default function SignupLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
