import type { Metadata } from "next";
import "./globals.css";
import "./grammar-a1-02-notes.css";
import "./grammar-knowledge-v23.css";
import "./multiskill-knowledge-v2.css";
import "./learning-visual.css";
import "./vocabulary-knowledge-v23.css";

const basePath=(process.env.NEXT_PUBLIC_BASE_PATH??'').replace(/\/$/,'');

export const metadata: Metadata = {
  title: "Self-Learning English",
  description: "A self-paced English learning platform with structured Grammar, Vocabulary, Reading, Writing and other skills.",
  other: {
    "codex-preview": "development",
  },
  icons: {
    icon: `${basePath}/favicon.svg`,
    shortcut: `${basePath}/favicon.svg`,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
