"use client";

import { generatorEntropyBits, type GeneratorOptions } from "@/lib/generator";

const TYPES = [
  ["lower", "Lowercase (a-z)"],
  ["upper", "Uppercase (A-Z)"],
  ["digits", "Digits (0-9)"],
  ["symbols", "Symbols (!@#...)"],
] as const;

export default function GeneratorOptionsPanel({
  options,
  onChange,
}: {
  options: GeneratorOptions;
  onChange: (options: GeneratorOptions) => void;
}) {
  const enabled = TYPES.filter(([key]) => options[key]).length;

  return (
    <details className="field">
      <summary>Generator options</summary>
      <label className="field">
        <span>Length: {options.length}</span>
        <input type="range" min={8} max={64} value={options.length}
          onChange={(e) => onChange({ ...options, length: Number(e.target.value) })} />
      </label>
      {TYPES.map(([key, label]) => (
        <label key={key} className="check">
          {/* The last selected type cannot be switched off, so a password can always be made. */}
          <input type="checkbox" checked={options[key]} disabled={options[key] && enabled === 1}
            onChange={(e) => onChange({ ...options, [key]: e.target.checked })} />
          {label}
        </label>
      ))}
      <label className="check">
        <input type="checkbox" checked={Boolean(options.excludeAmbiguous)}
          onChange={(e) => onChange({ ...options, excludeAmbiguous: e.target.checked })} />
        Avoid look-alike characters (0 O 1 l I)
      </label>
      <p className="muted">
        <small>About {Math.round(generatorEntropyBits(options))} bits of randomness.</small>
      </p>
    </details>
  );
}
