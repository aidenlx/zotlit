import type { App } from "obsidian";
import { Modal, TextComponent } from "obsidian";

import { normalizeFolderPath } from "@/lib/ensure-folder";
import { FolderSuggest } from "@/lib/folder-suggest";
import * as m from "@/lib/i18n/generated/messages";
import { cn } from "@/lib/utils";
import {
  dialogFooter,
  field,
  footerButton,
  frameDialog,
  note,
} from "@/setting-tab/profile-dialog";

export class LinkFolderModal extends Modal {
  readonly #folder: string;
  readonly #settle: (folder: string | null) => void;

  constructor(
    app: App,
    folder: string,
    settle: (folder: string | null) => void,
  ) {
    super(app);
    this.#folder = folder;
    this.#settle = settle;
  }

  override onOpen(): void {
    frameDialog(this);
    this.setTitle(m.link_notes_title());
    const body = this.contentEl.createDiv({
      cls: cn("zt:flex zt:flex-col zt:gap-4"),
    });
    body.createEl("p", { text: m.link_notes_folder_desc(), cls: cn("zt:m-0") });
    let folder = this.#folder;
    const input = new TextComponent(field(body, m.link_notes_folder_name()));
    input.inputEl.setAttr("data-link-notes-field", "folder");
    new FolderSuggest(this.app, input.inputEl).onSelect((chosen) => {
      input.setValue(chosen.isRoot() ? "/" : chosen.path);
      folder = input.getValue();
      update();
    });
    const status = note(body, { status: true });
    const exists = () => {
      const path = normalizeFolderPath(folder.trim());
      return path === "/" || this.app.vault.getFolderByPath(path) !== null;
    };
    const submit = () => {
      if (!exists()) return;
      this.#settle(folder);
      this.close();
    };
    const footer = dialogFooter(this);
    const find = footerButton(
      footer,
      m.link_notes_folder_continue(),
      submit,
    ).setCta();
    footerButton(footer, m.modal_cancel(), () => this.close());
    const update = () => {
      const found = exists();
      status.set(found ? "" : m.link_notes_folder_missing(), "error");
      find.setDisabled(!found);
    };
    input.onChange((typed) => {
      folder = typed;
      update();
    });
    input.setValue(folder);
    update();
    input.inputEl.focus();
    input.inputEl.select();
  }

  override onClose(): void {
    this.#settle(null);
    this.contentEl.empty();
  }
}
