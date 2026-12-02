import { describe, expect, it } from "vitest";
import { parseCsv } from "./csv";

describe("parseCsv", () => {
  it("parses plain rows", () => {
    expect(parseCsv("a,b,c\n1,2,3")).toEqual([["a", "b", "c"], ["1", "2", "3"]]);
  });

  it("handles quotes, escaped quotes and commas inside quotes", () => {
    expect(parseCsv('name,pw\n"Smith, J","pa""ss"')).toEqual([
      ["name", "pw"],
      ["Smith, J", 'pa"ss'],
    ]);
  });

  it("keeps line breaks inside quoted fields", () => {
    expect(parseCsv('a,b\n"line1\nline2",x')).toEqual([["a", "b"], ["line1\nline2", "x"]]);
  });

  it("handles CRLF, a trailing newline, a BOM and blank lines", () => {
    expect(parseCsv("\uFEFFa,b\r\n1,2\r\n\r\n3,4\r\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
      ["3", "4"],
    ]);
  });

  it("keeps empty fields and treats a mid-field quote literally", () => {
    expect(parseCsv('a,,c\nx,5"6,z')).toEqual([["a", "", "c"], ["x", '5"6', "z"]]);
  });

  it("returns nothing for empty input", () => {
    expect(parseCsv("")).toEqual([]);
    expect(parseCsv("\n\n")).toEqual([]);
  });
});
