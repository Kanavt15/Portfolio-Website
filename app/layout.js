import localFont from "next/font/local";
import "./globals.css";

const display = localFont({
  src: "../public/fonts/anybody-latin.woff2",
  variable: "--font-display",
  weight: "100 900",
  declarations: [{ prop: "font-stretch", value: "50% 150%" }],
});
const text = localFont({
  src: "../public/fonts/hanken-grotesk-latin.woff2",
  variable: "--font-text",
  weight: "100 900",
});

const title = "Kanav Trivedi, AI and full-stack developer";
const description =
  "Final-year Computer Engineering student in Mumbai. I build AI and full-stack software that shows where its answers come from.";

export const metadata = {
  title,
  description,
  keywords: ["Kanav Trivedi", "portfolio", "AI engineer", "full-stack developer", "RAG", "computer vision", "Three.js", "Mumbai"],
  openGraph: { title, description, type: "website" },
};

export const viewport = { themeColor: "#3b2d73" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-fg="light" className={`${display.variable} ${text.variable}`}>
      <body>{children}</body>
    </html>
  );
}
