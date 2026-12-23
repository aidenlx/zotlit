// Adds zotero-key to the text of a note and keeps all other text.
import { regex } from "arkregex";
import { parse, stringify } from "yaml";

import { FIELD_ZOTERO_KEY, FIELD_ZOTERO_NOTE_KEY } from "@/lib/constants";

const OPENING = regex("^---(\r?\n)");

interface PropertyBlock {
  readonly source: string;
  /** The offset of the closing line. */
  readonly end: number;
  readonly eol: string;
}

function propertyBlock(text: string): PropertyBlock | null {
  const opening = OPENING.exec(text);
  if (!opening) return null;
  const from = opening[0].length;
  let start = from;
  while (start <= text.length) {
    const newline = text.indexOf("\n", start);
    const end = newline === -1 ? text.length : newline;
    if (text.slice(start, end).replace(/\r$/, "") === "---")
      return { source: text.slice(from, start), end: start, eol: opening[1] };
    if (newline === -1) break;
    start = newline + 1;
  }
  return null;
}

/**
 * The properties as Obsidian reads them with the same parser. `null` when the
 * YAML has an error or is not a map, where Obsidian reads no property.
 */
function readProperties(
  source: string,
): Readonly<Record<string, unknown>> | null {
  try {
    const value: unknown = parse(source, { logLevel: "error" }) ?? {};
    return typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/** False when the note has a property block that Obsidian cannot read. */
export function hasReadableProperties(text: string): boolean {
  const block = propertyBlock(text);
  return block === null || readProperties(block.source) !== null;
}

export function withZoteroKey(text: string, indexedKey: string): string {
  const property = `${FIELD_ZOTERO_KEY}: ${stringify(indexedKey).trimEnd()}`;
  const block = propertyBlock(text);
  if (block) {
    const properties = readProperties(block.source);
    if (
      properties === null ||
      Object.hasOwn(properties, FIELD_ZOTERO_KEY) ||
      Object.hasOwn(properties, FIELD_ZOTERO_NOTE_KEY)
    )
      return text;
    return (
      text.slice(0, block.end) + property + block.eol + text.slice(block.end)
    );
  }
  const eol = /\r\n/.test(text) ? "\r\n" : "\n";
  return `---${eol}${property}${eol}---${eol}${text}`;
}
