import Link from "next/link";

export default function Home() {
  return (
    <main className="page">
      <h1>SecureVault</h1>
      <p className="muted">
        Your passwords are encrypted in your browser before they are saved. The
        server only ever stores data it cannot read.
      </p>
      <div className="row">
        <Link href="/signup"><button className="primary">Create account</button></Link>
        <Link href="/login"><button>Log in</button></Link>
      </div>
    </main>
  );
}
