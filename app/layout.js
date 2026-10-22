import "./globals.css";

export const metadata = {
  title: {
    default: "STEM Center",
    template: "%s · STEM Center",
  },
  description: "Books, equipment and tutoring, passed down between students in your program.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
