// Writes zotero-key to one note.
import { Effect } from "effect";
import type { TFile } from "obsidian";

import { Vault } from "@/lib/obsidian-vault";

import { withZoteroKey } from "./zotero-key";

export const linkNote = Effect.fn("LinkNotes.linkNote")(function* (
  file: TFile,
  indexedKey: string,
) {
  const vault = yield* Vault;
  let linked = false;
  yield* vault.process(file, (text) => {
    const next = withZoteroKey(text, indexedKey);
    linked = next !== text;
    return next;
  });
  return linked;
});
