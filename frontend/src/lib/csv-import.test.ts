import { describe, expect, it } from "vitest";
import { CsvImportError, parseCredentialsCsv } from "./csv-import";

const CHROME = `name,url,username,password,note
GitHub,https://github.com/login,me@example.com,s3cret-one,
"Bank, Main",https://www.mybank.example,me,"pa""ss word",two factor on phone
`;

const BITWARDEN = `folder,favorite,type,name,notes,fields,reprompt,login_uri,login_username,login_password,login_totp
Work,,login,Jira,,,0,"https://jira.example.com
https://jira-alt.example.com",me,jira-pass,
,,note,A secure note,just text,,0,,,,
Personal,1,login,Shop,,,0,https://shop.example,me2,shop-pass,
`;

describe("parseCredentialsCsv", () => {
  it("reads a Chrome or Edge export", () => {
    const r = parseCredentialsCsv(CHROME);
    expect(r.format).toBe("Chrome or Edge");
    expect(r.skipped).toBe(0);
    expect(r.items).toEqual([
      {
        title: "GitHub",
        username: "me@example.com",
        password: "s3cret-one",
        url: "https://github.com/login",
        notes: undefined,
        tags: undefined,
      },
      {
        title: "Bank, Main",
        username: "me",
        password: 'pa"ss word',
        url: "https://www.mybank.example",
        notes: "two factor on phone",
        tags: undefined,
      },
    ]);
  });

  it("reads a Bitwarden export: folder becomes a tag, notes and cards are skipped", () => {
    const r = parseCredentialsCsv(BITWARDEN);
    expect(r.format).toBe("Bitwarden");
    expect(r.skipped).toBe(1);
    expect(r.items.map((i) => i.title)).toEqual(["Jira", "Shop"]);
    expect(r.items[0].tags).toEqual(["work"]);
    expect(r.items[0].url).toBe("https://jira.example.com"); // first address only
    expect(r.items[1].tags).toEqual(["personal"]);
  });

  it("recognises Firefox exports and builds a title from the address", () => {
    const csv = "url,username,password,httpRealm,formActionOrigin,guid\nhttps://www.example.org/login,me,pw1,,,{abc}\n";
    const r = parseCredentialsCsv(csv);
    expect(r.format).toBe("Firefox");
    expect(r.items[0].title).toBe("example.org");
  });

  it("falls back to the username, then to a generic title", () => {
    const r = parseCredentialsCsv("username,password\nme,pw1\n,pw2\n");
    expect(r.items.map((i) => i.title)).toEqual(["me", "Imported item"]);
  });

  it("matches column names case-insensitively (1Password style)", () => {
    const r = parseCredentialsCsv("Title,Url,Username,Password,Notes,Type\nEmail,mail.example,me,pw1,hello,Login\n");
    expect(r.format).toBe("1Password");
    expect(r.items[0]).toMatchObject({ title: "Email", username: "me", password: "pw1", notes: "hello" });
  });

  it("skips rows without a password and keeps spaces inside passwords", () => {
    const r = parseCredentialsCsv('name,username,password\nA,me,\nB,me,"  spaced  "\n');
    expect(r.skipped).toBe(1);
    expect(r.items).toHaveLength(1);
    expect(r.items[0].password).toBe("  spaced  ");
  });

  it("rejects files that are empty or have no password column", () => {
    expect(() => parseCredentialsCsv("")).toThrow(CsvImportError);
    expect(() => parseCredentialsCsv("name,url\nA,b\n")).toThrow(CsvImportError);
  });

  it("caps very long values", () => {
    const long = "x".repeat(10_000);
    const r = parseCredentialsCsv(`name,password,notes\nA,pw1,${long}\n`);
    expect(r.items[0].notes).toHaveLength(5000);
  });
});
