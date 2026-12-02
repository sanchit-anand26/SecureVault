"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { isActive, NAV_LINKS } from "@/lib/nav";
import { useSession } from "@/lib/session";

export default function AppHeader() {
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const { session, setSession } = useSession();

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href={session ? "/vault" : "/"} className="brand">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          SecureVault
        </Link>

        {session ? (
          <>
            <nav className="site-nav" aria-label="Main">
              {NAV_LINKS.map((link) => (
                <Link key={link.href} href={link.href}
                  aria-current={isActive(pathname, link.href) ? "page" : undefined}>
                  {link.label}
                </Link>
              ))}
            </nav>
            <div className="site-account">
              <span className="muted account-email">{session.email}</span>
              <button onClick={() => { setSession(null); router.push("/"); }}>Log out</button>
            </div>
          </>
        ) : (
          <nav className="site-nav site-nav-end" aria-label="Account">
            <Link href="/login" aria-current={isActive(pathname, "/login") ? "page" : undefined}>
              Log in
            </Link>
            <Link href="/signup" className="nav-cta">Create account</Link>
          </nav>
        )}
      </div>
    </header>
  );
}
