// Reads the Zotero clues of a note and sorts scanned notes into the preview groups.
import { formatIndexedKey, parseItemSelectUri } from "@zotlit/db";

import { FIELD_CITEKEY } from "@/lib/constants";

export type NoteClue =
  | { readonly source: "link"; readonly indexedKey: string }
  | { readonly source: "citekey" | "filename"; readonly citekey: string };

const SELECT_LINK = /zotero:\/\/select\/[^\s"'`()<>[\]|]+/g;
const CITEKEY_PROPERTIES = [FIELD_CITEKEY, "citationKey"] as const;

export function noteClues(note: {
  readonly basename: string;
  readonly frontmatter: Readonly<Record<string, unknown>> | undefined;
  readonly text: string;
}): readonly [...NoteClue[], NoteClue] {
  const clues: NoteClue[] = [];
  for (const [uri] of note.text.matchAll(SELECT_LINK)) {
    const ref = parseItemSelectUri(uri);
    if (ref) {
      clues.push({
        source: "link",
        indexedKey: formatIndexedKey(ref.key, ref.groupID),
      });
      break;
    }
  }
  for (const property of CITEKEY_PROPERTIES) {
    const value = note.frontmatter?.[property];
    if (typeof value === "string" && value.trim() !== "") {
      clues.push({ source: "citekey", citekey: value.trim() });
      break;
    }
  }
  return [
    ...clues,
    { source: "filename", citekey: note.basename.replace(/^@/, "") },
  ];
}

export type PaperMatch =
  | { readonly kind: "unique"; readonly indexedKey: string }
  | { readonly kind: "ambiguous"; readonly candidates: readonly string[] }
  | { readonly kind: "missing" };

export function firstMatch(
  clues: readonly [...NoteClue[], NoteClue],
  matchOf: (clue: NoteClue) => PaperMatch,
): { readonly clue: NoteClue; readonly match: PaperMatch } {
  for (const clue of clues) {
    const match = matchOf(clue);
    if (match.kind !== "missing") return { clue, match };
  }
  return { clue: clues[0], match: { kind: "missing" } };
}

export type ScannedNote =
  | { readonly path: string; readonly state: "linked" | "unreadable" }
  | {
      readonly path: string;
      readonly state: "searched";
      readonly clue: NoteClue;
      readonly match: PaperMatch;
    };

export interface PlannedNote {
  readonly path: string;
  readonly clue: NoteClue;
}

export interface PaperNote extends PlannedNote {
  readonly indexedKey: string;
}

export interface LinkPlan {
  readonly ready: readonly PaperNote[];
  readonly linked: readonly string[];
  /** Notes whose properties Obsidian cannot read. */
  readonly unreadable: readonly string[];
  readonly ambiguous: readonly (PlannedNote & {
    readonly candidates: readonly string[];
  })[];
  readonly missing: readonly PlannedNote[];
  readonly taken: readonly (PaperNote & {
    readonly notes: readonly string[];
  })[];
  readonly shared: readonly PaperNote[];
}

export function planLinks(
  notes: readonly ScannedNote[],
  literatureNotesOf: (indexedKey: string) => readonly string[],
): LinkPlan {
  const linked: string[] = [];
  const unreadable: string[] = [];
  const ambiguous: LinkPlan["ambiguous"][number][] = [];
  const missing: PlannedNote[] = [];
  const taken: LinkPlan["taken"][number][] = [];
  const candidates: PaperNote[] = [];
  for (const note of notes) {
    if (note.state !== "searched") {
      (note.state === "linked" ? linked : unreadable).push(note.path);
      continue;
    }
    const { path, clue, match } = note;
    if (match.kind === "missing") missing.push({ path, clue });
    else if (match.kind === "ambiguous")
      ambiguous.push({ path, clue, candidates: match.candidates });
    else {
      const existing = literatureNotesOf(match.indexedKey);
      if (existing.length > 0)
        taken.push({
          path,
          clue,
          indexedKey: match.indexedKey,
          notes: existing,
        });
      else candidates.push({ path, clue, indexedKey: match.indexedKey });
    }
  }
  const ready: PaperNote[] = [];
  const shared: PaperNote[] = [];
  for (const group of Map.groupBy(
    candidates,
    (note) => note.indexedKey,
  ).values())
    (group.length > 1 ? shared : ready).push(...group);
  return { ready, linked, unreadable, ambiguous, missing, taken, shared };
}
