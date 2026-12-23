// The preview and result lists of the Link existing notes dialog.
import * as m from "@/lib/i18n/generated/messages";
import { cn } from "@/lib/utils";
import type { BatchRow } from "@/views/batch-modal/dom";
import {
  listGroup,
  ROW_ICON,
  ROW_ICON_CLASS,
  RowStatusBoard,
  section,
} from "@/views/batch-modal/dom";
import type { BatchCounts, BatchManifest } from "@/views/batch-modal/types";

import type { NoteClue } from "./plan";
import type { LinkScan } from "./scan";

export interface LinkTask extends BatchRow {
  readonly id: number;
  readonly notePath: string;
  readonly indexedKey: string;
}

type RowStatus = "done" | "skipped" | "failed";

function sourceOf(clue: NoteClue): string {
  switch (clue.source) {
    case "link":
      return m.link_notes_source_link({ key: clue.indexedKey });
    case "citekey":
      return m.link_notes_source_citekey({ citekey: clue.citekey });
    case "filename":
      return m.link_notes_source_filename({ citekey: clue.citekey });
  }
}

const SKIPPED_ICON = { icon: "minus", colorCls: cn("zt:text-(--text-muted)") };

interface SkipGroup {
  readonly header: (count: number) => string;
  readonly items: readonly BatchRow[];
}

export class LinkManifest implements BatchManifest {
  readonly tasks: readonly LinkTask[];
  readonly #scan: LinkScan;
  readonly #rows = new RowStatusBoard();
  readonly #linked: SkipGroup;
  readonly #skipped: readonly SkipGroup[];

  constructor(scan: LinkScan) {
    this.#scan = scan;
    const { linked, unreadable, ambiguous, missing, taken, shared } = scan.plan;
    this.#linked = {
      header: (count) => m.link_notes_group_linked({ count }),
      items: linked.map((path) => ({ label: path })),
    };
    this.#skipped = [
      {
        header: (count) => m.link_notes_group_unreadable({ count }),
        items: unreadable.map((path) => ({
          label: path,
          reason: m.link_notes_reason_unreadable(),
        })),
      },
      {
        header: (count) => m.link_notes_group_ambiguous({ count }),
        items: ambiguous.map((note) => ({
          label: note.path,
          reason: m.link_notes_reason_papers({
            source: sourceOf(note.clue),
            titles: note.candidates.map((key) => this.#title(key)).join("; "),
          }),
        })),
      },
      {
        header: (count) => m.link_notes_group_missing({ count }),
        items: missing.map((note) => ({
          label: note.path,
          reason: sourceOf(note.clue),
        })),
      },
      {
        header: (count) => m.link_notes_group_taken({ count }),
        items: taken.map((note) => ({
          label: note.path,
          reason: m.link_notes_reason_taken({
            source: sourceOf(note.clue),
            title: this.#title(note.indexedKey),
            notes: note.notes.join(", "),
          }),
        })),
      },
      {
        header: (count) => m.link_notes_group_shared({ count }),
        items: shared.map((note) => ({
          label: note.path,
          reason: this.#paperReason(note.clue, note.indexedKey),
        })),
      },
    ];
    this.tasks = scan.plan.ready.map((note, id) => ({
      id,
      label: note.path,
      notePath: note.path,
      indexedKey: note.indexedKey,
      reason: this.#paperReason(note.clue, note.indexedKey),
    }));
  }

  get counts(): BatchCounts {
    return {
      actionable: this.tasks.length,
      notFound: this.#scan.plan.missing.length,
    };
  }

  get alreadyLinked(): number {
    return this.#linked.items.length;
  }

  get skipped(): number {
    return this.#skipped.reduce((sum, group) => sum + group.items.length, 0);
  }

  #title(indexedKey: string): string {
    return this.#scan.titles.get(indexedKey) || m.link_notes_untitled();
  }

  #paperReason(clue: NoteClue, indexedKey: string): string {
    return m.link_notes_reason_paper({
      source: sourceOf(clue),
      title: this.#title(indexedKey),
    });
  }

  renderList(parent: HTMLElement): void {
    this.#rows.unmount();
    if (this.tasks.length > 0)
      section(parent, m.link_notes_group_ready({ count: this.tasks.length }), {
        items: this.tasks,
        renderRow: (ul, task) => this.#rows.mount(ul, task),
      });
    this.#renderSkipped(parent);
  }

  setRowStatus(id: number, status: RowStatus): void {
    this.#rows.set(id, status);
  }

  renderSummary(
    parent: HTMLElement,
    finalStatus: ReadonlyMap<number, RowStatus>,
  ): void {
    this.#rows.unmount();
    const done = this.tasks.filter(
      (task) => finalStatus.get(task.id) === "done",
    );
    listGroup(parent, {
      header: m.link_notes_group_done({ count: done.length }),
      items: done,
      icon: ROW_ICON.done,
      colorCls: ROW_ICON_CLASS.done,
    });
    const aborted = this.tasks.filter((task) => !finalStatus.has(task.id));
    listGroup(parent, {
      header: m.link_notes_group_aborted({ count: aborted.length }),
      items: aborted,
      icon: ROW_ICON.pending,
      colorCls: ROW_ICON_CLASS.pending,
    });
    this.#renderSkipped(parent);
  }

  #renderSkipped(parent: HTMLElement): void {
    for (const { header, items } of [this.#linked, ...this.#skipped])
      listGroup(parent, {
        header: header(items.length),
        items,
        ...SKIPPED_ICON,
      });
  }
}
