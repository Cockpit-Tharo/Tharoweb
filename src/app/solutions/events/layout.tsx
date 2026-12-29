import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Event Planner & Wedding OS | Tharo.tech",
  description:
    "Invitation covers, family invite codes, ceremony delay sync, room allotment, airport pickup batches, and offline gate check in for weddings and planners.",
  openGraph: {
    title: "Event Planner & Wedding OS | Tharo.tech",
    description:
      "Keep guests, hosts, airport cars, and gate security reading from one updated wedding plan.",
  },
};

export default function EventsSolutionLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
