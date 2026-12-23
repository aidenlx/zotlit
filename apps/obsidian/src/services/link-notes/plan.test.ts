import { describe, expect, it } from "vitest";

import type { NoteClue, PaperMatch, ScannedNote } from "./plan";
import { firstMatch, noteClues, planLinks } from "./plan";

const note = (
  basename: string,
  frontmatter?: Record<string, unknown>,
  text = "",
) => noteClues({ basename, frontmatter, text });

describe("noteClues", () => {
  it.each([
    [
      "a group select link in the body",
      note(
        "smith2020",
        undefined,
        "See [Zotero](zotero://select/groups/42/items/ABCD2345).",
      ),
      [
        { source: "link", indexedKey: "ABCD2345g42" },
        { source: "filename", citekey: "smith2020" },
      ],
    ],
    [
      "a select link, then a citekey property, then the file name",
      note(
        "@smith2020",
        { citekey: "jones2021" },
        "[open](zotero://select/library/items/ABCD2345)",
      ),
      [
        { source: "link", indexedKey: "ABCD2345" },
        { source: "citekey", citekey: "jones2021" },
        { source: "filename", citekey: "smith2020" },
      ],
    ],
    [
      "only the first readable select link",
      note(
        "x",
        undefined,
        "zotero://select/items/@smith2020 zotero://select/library/items/EFGH6789 zotero://select/library/items/IJKL6789",
      ),
      [
        { source: "link", indexedKey: "EFGH6789" },
        { source: "filename", citekey: "x" },
      ],
    ],
    [
      "a citekey property when no link reads",
      note(
        "@smith2020",
        { citekey: " jones2021 " },
        "zotero://select/items/@jones2021",
      ),
      [
        { source: "citekey", citekey: "jones2021" },
        { source: "filename", citekey: "smith2020" },
      ],
    ],
    [
      "a citationKey property",
      note("smith2020", { citationKey: "jones2021" }),
      [
        { source: "citekey", citekey: "jones2021" },
        { source: "filename", citekey: "smith2020" },
      ],
    ],
    [
      "only the file name when the citekey property is blank",
      note("smith2020", { citekey: "" }),
      [{ source: "filename", citekey: "smith2020" }],
    ],
    [
      "the file name without one leading @",
      note("@@smith2020"),
      [{ source: "filename", citekey: "@smith2020" }],
    ],
  ])("reads %s", (_, clues, expected) => {
    expect(clues).toEqual(expected);
  });
});

describe("firstMatch", () => {
  const link: NoteClue = { source: "link", indexedKey: "ABCD2345" };
  const property: NoteClue = { source: "citekey", citekey: "jones2021" };
  const filename: NoteClue = { source: "filename", citekey: "smith2020" };
  const matching =
    (matches: Partial<Record<string, PaperMatch>>) => (clue: NoteClue) =>
      matches[clue.source] ?? { kind: "missing" as const };

  it("takes the first source that finds a paper", () => {
    expect(
      firstMatch(
        [link, property, filename],
        matching({
          citekey: { kind: "unique", indexedKey: "JONS2345" },
          filename: { kind: "unique", indexedKey: "SMTH2345" },
        }),
      ),
    ).toEqual({
      clue: property,
      match: { kind: "unique", indexedKey: "JONS2345" },
    });
  });

  it("stops at a source that finds several papers", () => {
    expect(
      firstMatch(
        [link, filename],
        matching({
          link: { kind: "ambiguous", candidates: ["AMBG2345", "AMBG6789"] },
          filename: { kind: "unique", indexedKey: "SMTH2345" },
        }),
      ),
    ).toEqual({
      clue: link,
      match: { kind: "ambiguous", candidates: ["AMBG2345", "AMBG6789"] },
    });
  });

  it("reports the first source when no source finds a paper", () => {
    expect(firstMatch([link, filename], matching({}))).toEqual({
      clue: link,
      match: { kind: "missing" },
    });
  });
});

describe("planLinks", () => {
  const clue = { source: "filename", citekey: "k" } as const;
  const unique = (path: string, indexedKey: string): ScannedNote => ({
    path,
    state: "searched",
    clue,
    match: { kind: "unique", indexedKey },
  });
  const held: Record<string, readonly string[]> = {
    TAKN2345: ["literatures/Taken.md"],
    BOTH2345: ["literatures/Both.md"],
  };
  const plan = planLinks(
    [
      { path: "a.md", state: "linked" },
      { path: "j.md", state: "unreadable" },
      { path: "b.md", state: "searched", clue, match: { kind: "missing" } },
      {
        path: "c.md",
        state: "searched",
        clue,
        match: { kind: "ambiguous", candidates: ["AMBG2345", "AMBG6789"] },
      },
      unique("d.md", "TAKN2345"),
      unique("e.md", "SHRD2345"),
      unique("f.md", "REDY2345"),
      unique("g.md", "SHRD2345"),
      unique("h.md", "BOTH2345"),
      unique("i.md", "BOTH2345"),
    ],
    (indexedKey) => held[indexedKey] ?? [],
  );

  it("lists a note that has zotero-key as already linked", () => {
    expect(plan.linked).toEqual(["a.md"]);
  });

  it("skips a note whose properties Obsidian cannot read", () => {
    expect(plan.unreadable).toEqual(["j.md"]);
  });

  it("skips a note whose paper is not found", () => {
    expect(plan.missing).toEqual([{ path: "b.md", clue }]);
  });

  it("skips a note whose citation key several papers hold, with those papers", () => {
    expect(plan.ambiguous).toEqual([
      { path: "c.md", clue, candidates: ["AMBG2345", "AMBG6789"] },
    ]);
  });

  it("skips a note whose paper has a literature note and names that note, before it checks other candidates", () => {
    expect(plan.taken).toEqual([
      {
        path: "d.md",
        clue,
        indexedKey: "TAKN2345",
        notes: ["literatures/Taken.md"],
      },
      {
        path: "h.md",
        clue,
        indexedKey: "BOTH2345",
        notes: ["literatures/Both.md"],
      },
      {
        path: "i.md",
        clue,
        indexedKey: "BOTH2345",
        notes: ["literatures/Both.md"],
      },
    ]);
  });

  it("skips every note that matches one paper and lists them together", () => {
    expect(plan.shared).toEqual([
      { path: "e.md", clue, indexedKey: "SHRD2345" },
      { path: "g.md", clue, indexedKey: "SHRD2345" },
    ]);
  });

  it("links a note whose paper no other note claims", () => {
    expect(plan.ready).toEqual([
      { path: "f.md", clue, indexedKey: "REDY2345" },
    ]);
  });
});
