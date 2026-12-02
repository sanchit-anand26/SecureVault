import Link from "next/link";

const STEPS = [
  {
    title: "Your master password stays with you",
    text: "It is turned into two separate keys in your browser. One unlocks your vault, the other proves who you are. Only the second is ever sent to the server.",
  },
  {
    title: "Everything is encrypted before it leaves",
    text: "Each item is sealed with AES-256-GCM on your device, so passwords, usernames and notes never travel in readable form.",
  },
  {
    title: "The server only stores ciphertext",
    text: "Even with full access to the database there is nothing readable to steal. Without your master password, your data stays locked.",
  },
];

const FEATURES = [
  ["Zero-knowledge encryption", "Client-side AES-256-GCM with PBKDF2 and HKDF key derivation."],
  ["Password generator", "Random passwords from your browser's secure random source, with strength feedback."],
  ["Security score", "Finds weak, reused and old passwords, plus an opt-in breached-password check."],
  ["Two-factor authentication", "Authenticator-app codes and one-time recovery codes."],
  ["Encrypted backups", "Export your vault with a separate passphrase and import it anywhere."],
  ["Activity and auto-lock", "See sign-ins and failed attempts, and lock automatically when idle."],
];

export default function Home() {
  return (
    <main className="page page-wide">
      <section className="hero">
        <h1>Your passwords, encrypted before they leave your device.</h1>
        <p className="muted">
          SecureVault is a zero-knowledge password manager. The server only ever
          stores data it cannot read, so a breach of the database does not expose
          your passwords.
        </p>
        <div className="row">
          <Link href="/signup"><button className="primary">Create account</button></Link>
          <Link href="/login"><button>Log in</button></Link>
        </div>
      </section>

      <h2>How it works</h2>
      <div className="grid">
        {STEPS.map((step, i) => (
          <section key={step.title} className="card">
            <span className="step-number" aria-hidden="true">{i + 1}</span>
            <h3>{step.title}</h3>
            <p className="muted">{step.text}</p>
          </section>
        ))}
      </div>

      <h2>What you get</h2>
      <div className="grid">
        {FEATURES.map(([title, text]) => (
          <section key={title} className="card">
            <h3>{title}</h3>
            <p className="muted">{text}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
