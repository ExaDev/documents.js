import { describe, expect, it } from "vitest";
import { bytes } from "./test-support/bytes";
import type { RtfToken } from "./tokenize";
import { tokenizeRtf } from "./tokenize";

// Every fixture here is taken or minimally adapted from the RTF 1.9.1 specification's own examples and its own stated tokenization rules ("Control Word", "Control Symbol", "Group", "Destinations", "Special Characters"), so a failure names a spec rule rather than a preference.

function textOf(token: RtfToken | undefined): string {
  if (token?.kind !== "text") {
    throw new Error(`expected a text token, got ${token?.kind ?? "nothing"}`);
  }
  return Array.from(token.bytes, (unit) => String.fromCharCode(unit)).join("");
}

describe("control word tokenization", () => {
  it("reads a bare control word terminated by a backslash", () => {
    expect(tokenizeRtf(bytes("\\par\\pard"))).toEqual([
      { kind: "controlWord", name: "par" },
      { kind: "controlWord", name: "pard" },
    ]);
  });

  it("discards a single space delimiter without emitting it as text", () => {
    expect(tokenizeRtf(bytes("\\par hello"))).toEqual([
      { kind: "controlWord", name: "par" },
      { kind: "text", bytes: bytes("hello") },
    ]);
  });

  it("keeps every space after the first, because only one space is the delimiter", () => {
    expect(textOf(tokenizeRtf(bytes("\\par  hello"))[1])).toBe(" hello");
  });

  it("reads a positive numeric parameter", () => {
    expect(tokenizeRtf(bytes("\\fs24"))).toEqual([
      { kind: "controlWord", name: "fs", param: 24 },
    ]);
  });

  it("reads a negative numeric parameter, as \\u-4064 for U+F020 in the spec's own Unicode example", () => {
    expect(tokenizeRtf(bytes("\\u-4064"))).toEqual([
      { kind: "controlWord", name: "u", param: -4064 },
    ]);
  });

  it("discards the space delimiting a parameterised control word", () => {
    expect(tokenizeRtf(bytes("\\fs24 Text"))).toEqual([
      { kind: "controlWord", name: "fs", param: 24 },
      { kind: "text", bytes: bytes("Text") },
    ]);
  });

  it("terminates a control word at a non-letter non-digit without consuming it", () => {
    expect(tokenizeRtf(bytes("\\pard{"))).toEqual([
      { kind: "controlWord", name: "pard" },
      { kind: "groupStart" },
    ]);
  });

  it("stops a control word name at 32 letters, the spec's stated maximum", () => {
    const overlong = "a".repeat(40);
    const [token] = tokenizeRtf(bytes(`\\${overlong}`));
    expect(token).toEqual({ kind: "controlWord", name: "a".repeat(32) });
  });

  it("stops a control word's parameter at 10 digits, leaving the overflow as text", () => {
    // 10 digits comfortably covers every real RTF parameter (a signed 32-bit value never needs more than 11 characters including its sign), so a producer emitting an 11th digit is emitting a second, separate value that must not silently fold into the first.
    expect(tokenizeRtf(bytes("\\ab1234567890123"))).toEqual([
      { kind: "controlWord", name: "ab", param: 1234567890 },
      { kind: "text", bytes: bytes("123") },
    ]);
  });

  it("reads an uppercase letter as part of a control word's name, not just lowercase", () => {
    expect(tokenizeRtf(bytes("\\PARD"))).toEqual([
      { kind: "controlWord", name: "PARD" },
    ]);
  });

  it("includes the letters at both ends of each ASCII letter range", () => {
    // 'A'/'Z' and 'a'/'z' are the exact boundaries isAsciiLetter checks — an off-by-one there would exclude exactly these four letters.
    expect(tokenizeRtf(bytes("\\AzaZ"))).toEqual([
      { kind: "controlWord", name: "AzaZ" },
    ]);
  });

  it("terminates a control word's name at the byte just past 'Z', which is not a letter", () => {
    // '[' (0x5b) is the byte immediately after 'Z' (0x5a); a boundary error in isAsciiLetter's own upper-case range would swallow it into the name.
    expect(tokenizeRtf(bytes("\\ab[cd"))).toEqual([
      { kind: "controlWord", name: "ab" },
      { kind: "text", bytes: bytes("[cd") },
    ]);
  });

  it("terminates a control word's name at the byte just before 'A', which is not a letter", () => {
    // '@' (0x40) is the byte immediately before 'A' (0x41).
    expect(tokenizeRtf(bytes("\\@ab"))).toEqual([
      { kind: "controlSymbol", symbol: "@" },
      { kind: "text", bytes: bytes("ab") },
    ]);
  });

  it("puts a lone minus sign back as text when no digit follows it", () => {
    expect(tokenizeRtf(bytes("\\pard-x"))).toEqual([
      { kind: "controlWord", name: "pard" },
      { kind: "text", bytes: bytes("-x") },
    ]);
  });

  it("carries no param property at all for a parameterless control word", () => {
    const [token] = tokenizeRtf(bytes("\\par"));
    expect(token).not.toHaveProperty("param");
  });
});

describe("control symbol tokenization", () => {
  it("reads a control symbol and does not treat a following space as a delimiter", () => {
    expect(tokenizeRtf(bytes("\\~ x"))).toEqual([
      { kind: "controlSymbol", symbol: "~" },
      { kind: "text", bytes: bytes(" x") },
    ]);
  });

  it("reads the escaped literals \\\\, \\{ and \\} the spec names for using those characters as text", () => {
    expect(tokenizeRtf(bytes("\\\\\\{\\}"))).toEqual([
      { kind: "controlSymbol", symbol: "\\" },
      { kind: "controlSymbol", symbol: "{" },
      { kind: "controlSymbol", symbol: "}" },
    ]);
  });

  it("reads the ignorable-destination marker \\* as a control symbol", () => {
    expect(tokenizeRtf(bytes("{\\*\\generator X}"))).toEqual([
      { kind: "groupStart" },
      { kind: "controlSymbol", symbol: "*" },
      { kind: "controlWord", name: "generator" },
      { kind: "text", bytes: bytes("X") },
      { kind: "groupEnd" },
    ]);
  });

  it("reads \\'hh as a hexadecimal byte value", () => {
    expect(tokenizeRtf(bytes("\\'e9"))).toEqual([{ kind: "hex", byte: 0xe9 }]);
  });

  it("reads an uppercase hex digit too, not only lowercase", () => {
    expect(tokenizeRtf(bytes("\\'E9"))).toEqual([{ kind: "hex", byte: 0xe9 }]);
  });

  it("includes the digits at both ends of the lowercase and uppercase hex letter ranges", () => {
    // 'a'/'f' and 'A'/'F' are the exact boundaries hexDigitValue checks.
    expect(tokenizeRtf(bytes("\\'af"))).toEqual([{ kind: "hex", byte: 0xaf }]);
    expect(tokenizeRtf(bytes("\\'AF"))).toEqual([{ kind: "hex", byte: 0xaf }]);
  });

  it("falls back to a control symbol when the byte just past 'f'/'F' isn't a hex digit", () => {
    // 'g' (0x67) and 'G' (0x47) are the bytes immediately past hexDigitValue's own lowercase/uppercase ranges — a boundary error would misread them as valid hex digits instead of falling through to the ordinary control-symbol production.
    expect(tokenizeRtf(bytes("\\'gg"))).toEqual([
      { kind: "controlSymbol", symbol: "'" },
      { kind: "text", bytes: bytes("gg") },
    ]);
  });

  it("falls back to a control symbol when the byte just before 'A' isn't a hex digit", () => {
    // '@' (0x40) is the byte immediately below hexDigitValue's own uppercase-letter range — a lower-bound error there would misread it as a valid hex digit worth 9 instead of falling through.
    expect(tokenizeRtf(bytes("\\'@@"))).toEqual([
      { kind: "controlSymbol", symbol: "'" },
      { kind: "text", bytes: bytes("@@") },
    ]);
  });

  it("treats a backslash before a line break as \\par, per the spec's carriage-return rule", () => {
    expect(tokenizeRtf(bytes("a\\\r\nb"))).toEqual([
      { kind: "text", bytes: bytes("a") },
      { kind: "controlWord", name: "par" },
      { kind: "text", bytes: bytes("b") },
    ]);
  });

  it("treats a backslash before a bare LF (no CR) as \\par too", () => {
    expect(tokenizeRtf(bytes("a\\\nb"))).toEqual([
      { kind: "text", bytes: bytes("a") },
      { kind: "controlWord", name: "par" },
      { kind: "text", bytes: bytes("b") },
    ]);
  });

  it("treats a backslash before a bare CR (no following LF) as \\par, consuming only the CR", () => {
    expect(tokenizeRtf(bytes("a\\\rb"))).toEqual([
      { kind: "text", bytes: bytes("a") },
      { kind: "controlWord", name: "par" },
      { kind: "text", bytes: bytes("b") },
    ]);
  });

  it("does not fold an LF-then-CR (the reverse order) into a single \\par consumption", () => {
    // Only a CR immediately followed by an LF collapses into one \par; here the backslash-LF is its own \par and the CR that follows is an ordinary ignorable bare CR, not a second character \par swallows.
    expect(tokenizeRtf(bytes("a\\\n\rb"))).toEqual([
      { kind: "text", bytes: bytes("a") },
      { kind: "controlWord", name: "par" },
      { kind: "text", bytes: bytes("b") },
    ]);
  });

  it("treats a trailing lone backslash with nothing after it as literal text", () => {
    expect(tokenizeRtf(bytes("abc\\"))).toEqual([
      { kind: "text", bytes: bytes("abc\\") },
    ]);
  });
});

describe("group and text tokenization", () => {
  it("ignores bare CRLF in text, which the spec says a reader must skip", () => {
    expect(tokenizeRtf(bytes("one\r\ntwo"))).toEqual([
      { kind: "text", bytes: bytes("onetwo") },
    ]);
  });

  it("tokenizes the specification's own worked header example into balanced groups", () => {
    const sample =
      "{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0\\froman Tms Rmn;}{\\f1\\fdecor Symbol;}}" +
      "{\\colortbl;\\red0\\green0\\blue0;}\\pard\\plain \\fs20 This is plain text.\\par}";
    const tokens = tokenizeRtf(bytes(sample));
    const starts = tokens.filter((token) => token.kind === "groupStart").length;
    const ends = tokens.filter((token) => token.kind === "groupEnd").length;
    // The five groups the fixture spells: the file group, the \fonttbl group, one group per <fontinfo>, and the \colortbl group.
    expect(starts).toBe(5);
    expect(ends).toBe(5);
    expect(tokens[0]).toEqual({ kind: "groupStart" });
    expect(tokens[1]).toEqual({ kind: "controlWord", name: "rtf", param: 1 });
    expect(tokens.at(-1)).toEqual({ kind: "groupEnd" });
  });

  it("reads \\binN as exactly N raw bytes, braces and backslashes included", () => {
    const payload = "{\\}";
    expect(tokenizeRtf(bytes(`\\bin3 ${payload}!`))).toEqual([
      { kind: "binary", bytes: bytes(payload) },
      { kind: "text", bytes: bytes("!") },
    ]);
  });

  it("stops a \\binN run at end of input rather than reading past it", () => {
    expect(tokenizeRtf(bytes("\\bin9 ab"))).toEqual([
      { kind: "binary", bytes: bytes("ab") },
    ]);
  });

  it("does not treat \\bin0 as a binary run at all — N must be strictly positive", () => {
    expect(tokenizeRtf(bytes("\\bin0 x"))).toEqual([
      { kind: "controlWord", name: "bin", param: 0 },
      { kind: "text", bytes: bytes("x") },
    ]);
  });
});
