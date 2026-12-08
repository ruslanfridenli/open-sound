import type { Metadata } from "next";
import { SupportWallets } from "@/components/support-wallets";

export const metadata: Metadata = {
  title: "support · open sound",
  description: "support open sound with a github star or a crypto donation."
};

export default function SupportPage() {
  return <SupportWallets />;
}
