import { Martian_Mono, Schibsted_Grotesk } from "next/font/google";
import "./globals.css";

const schibsted = Schibsted_Grotesk({
  variable: "--font-schibsted",
  subsets: ["latin"],
});

const martian = Martian_Mono({
  variable: "--font-martian",
  subsets: ["latin"],
});

export const metadata = {
  title: {
    default: "STEM Center",
    template: "%s · STEM Center",
  },
  description: "Books, equipment and tutoring, passed down between students in your program.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${schibsted.variable} ${martian.variable}`}>
      <body>{children}</body>
    </html>
  );
}
