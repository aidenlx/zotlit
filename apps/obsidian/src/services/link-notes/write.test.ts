import { it } from "@effect/vitest";
import { Effect } from "effect";
import { describe, expect } from "vitest";

import { MemoryVault } from "@/lib/__fixtures__/obsidian-vault";
import { layerVaultFrom } from "@/lib/obsidian-vault";

import { linkNote } from "./write";

const linked = (text: string, indexedKey = "ABCD2345") =>
  Effect.gen(function* () {
    const vault = new MemoryVault();
    const file = vault.add("literatures/smith2020.md", text);
    const result = yield* linkNote(file, indexedKey).pipe(
      Effect.provide(layerVaultFrom(vault)),
    );
    return { result, text: vault.contents.get(file.path) ?? "" };
  });

describe("linkNote", () => {
  it.effect.each([
    [
      "properties with comments, quotes, a flow list and a block scalar",
      [
        "---",
        "# Zotero Integration",
        "title: 'Smith: \"A study\"'",
        "tags: [paper,  reading ]",
        "abstract: |",
        "  First line.",
        "    Indented.",
        "---",
        "Body with [[@smith2020]] and ---",
        "",
      ].join("\n"),
      [
        "---",
        "# Zotero Integration",
        "title: 'Smith: \"A study\"'",
        "tags: [paper,  reading ]",
        "abstract: |",
        "  First line.",
        "    Indented.",
        "zotero-key: ABCD2345",
        "---",
        "Body with [[@smith2020]] and ---",
        "",
      ].join("\n"),
    ],
    [
      "Windows line endings",
      "---\r\ncitekey: smith2020\r\n---\r\nBody\r\n",
      "---\r\ncitekey: smith2020\r\nzotero-key: ABCD2345\r\n---\r\nBody\r\n",
    ],
    [
      "no properties",
      "# Smith 2020\n\nBody",
      "---\nzotero-key: ABCD2345\n---\n# Smith 2020\n\nBody",
    ],
    [
      "a horizontal rule but no properties",
      "Intro\n---\nBody",
      "---\nzotero-key: ABCD2345\n---\nIntro\n---\nBody",
    ],
  ] as const)("adds only zotero-key to %s", ([, before, after]) =>
    Effect.gen(function* () {
      const { result, text } = yield* linked(before);
      expect(result).toBe(true);
      expect(text).toBe(after);
    }),
  );

  it.effect.each([
    [
      "a title with a colon, as the default Citations template writes it",
      "---\ntitle: Smith: A study\nauthors: Jane Smith\nyear: 2020\n---\n\nBody",
    ],
    [
      "a second zotero-key",
      "---\nzotero-key: ABCD2345\nzotero-key: ABCD2345\n---\nBody",
    ],
    ["an alias without an anchor", "---\ntitle: *Smith\n---\nBody"],
    ["text in place of properties", "---\nIntro\n---\nBody"],
  ] as const)("leaves a note whose properties hold %s", ([, before]) =>
    Effect.gen(function* () {
      const { result, text } = yield* linked(before);
      expect(text).toBe(before);
      expect(result).toBe(false);
    }),
  );

  it.effect("writes a key of digits as text", () =>
    Effect.gen(function* () {
      const { text } = yield* linked("---\n---\n", "23456789");
      expect(text).toBe('---\nzotero-key: "23456789"\n---\n');
    }),
  );

  it.effect("leaves a note whose properties already hold zotero-key", () =>
    Effect.gen(function* () {
      const before = "---\ncitekey: smith2020\nzotero-key: WXYZ6789\n---\nBody";
      const { result, text } = yield* linked(before);
      expect(result).toBe(false);
      expect(text).toBe(before);
    }),
  );
  it.effect("leaves an Imported Note, so it never holds both keys", () =>
    Effect.gen(function* () {
      const before = "---\nzotero-note-key: NOTE2345\n---\nBody";
      const { result, text } = yield* linked(before);
      expect(
        text,
        "zotero-key and zotero-note-key must not appear on the same file",
      ).toBe(before);
      expect(result).toBe(false);
    }),
  );
});
