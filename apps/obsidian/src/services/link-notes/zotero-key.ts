// Adds zotero-key to the text of a note and keeps all other text.
import { regex } from "arkregex";
import { parseDocument, stringify } from "yaml";

import { FIELD_ZOTERO_KEY, FIELD_ZOTERO_NOTE_KEY } from "@/lib/constants";

const OPENING = regex("^---(\r?\n)");

export function withZoteroKey(text: string, indexedKey: string): string {
  const property = `${FIELD_ZOTERO_KEY}: ${stringify(indexedKey).trimEnd()}`;
  const opening = OPENING.exec(text);
  if (opening) {
    const [, eol] = opening;
    let start = opening[0].length;
    while (start <= text.length) {
      const newline = text.indexOf("\n", start);
      const end = newline === -1 ? text.length : newline;
      if (text.slice(start, end).replace(/\r$/, "") === "---") {
        const properties = text.slice(opening[0].length, start);
        const document = parseDocument(properties);
        if (
          document.has(FIELD_ZOTERO_KEY) ||
          document.has(FIELD_ZOTERO_NOTE_KEY)
        )
          return text;
        return text.slice(0, start) + property + eol + text.slice(start);
      }
      if (newline === -1) break;
      start = newline + 1;
    }
  }
  const eol = /\r\n/.test(text) ? "\r\n" : "\n";
  return `---${eol}${property}${eol}---${eol}${text}`;
}
