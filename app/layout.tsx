import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Barack Group Puncher",
  description: "Minimal employee clock in and clock out software with geolocation and Excel export."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
