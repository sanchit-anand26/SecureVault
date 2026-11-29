import type { ReactNode } from "react";
import AutoLock from "@/components/AutoLock";
import { SessionProvider } from "@/lib/session";
import "./globals.css";

export const metadata = {
  title: "SecureVault",
  description: "Zero-knowledge password manager",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SessionProvider>
          <AutoLock />
          {children}
        </SessionProvider>
      </body>
    </html>
  );
}
