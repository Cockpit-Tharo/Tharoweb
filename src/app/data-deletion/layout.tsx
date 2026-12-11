import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "User Data Deletion & Meta Callback | Tharo Technologies",
  description:
    "Verify automated Meta WhatsApp user data deletion status by confirmation code or submit an erasure request to Tharo Technologies LLP.",
  openGraph: {
    title: "User Data Deletion | Tharo Technologies",
    description:
      "Automated Meta Tech Provider data deletion status lookup and WhatsApp Business disconnection guide.",
  },
};

export default function DataDeletionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
