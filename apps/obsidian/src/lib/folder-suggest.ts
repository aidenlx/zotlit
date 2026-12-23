import type { TFolder } from "obsidian";
import { AbstractInputSuggest, prepareSimpleSearch } from "obsidian";

export class FolderSuggest extends AbstractInputSuggest<TFolder> {
  override getSuggestions(query: string): TFolder[] {
    const search = prepareSimpleSearch(query);
    return this.app.vault
      .getAllFolders(true)
      .filter((folder) => search(folder.path) !== null);
  }

  override renderSuggestion(folder: TFolder, el: HTMLElement): void {
    el.setText(folder.isRoot() ? "/" : folder.path);
  }
}
