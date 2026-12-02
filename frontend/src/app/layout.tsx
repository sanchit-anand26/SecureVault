import type { ReactNode } from "react";
import AppHeader from "@/components/AppHeader";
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
          <a className="skip-link" href="#main">Skip to content</a>
          <AppHeader />
          <div id="main">{children}</div>
          <footer className="site-footer">
            SecureVault, a zero-knowledge password manager. Your vault is encrypted in your browser.
          </footer>
        </SessionProvider>
      </body>
    </html>
  );
}
