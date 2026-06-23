import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ProofSnap — Living Proof of Existence on Filecoin",
  description:
    "Upload a file and watch it get cryptographically proven alive on Filecoin in real-time.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
