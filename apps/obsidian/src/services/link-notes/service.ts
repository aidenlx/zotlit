// Link existing notes to Zotero: the folder dialog, the preview, the run, and the command.
import { Context, Effect, Layer } from "effect";

import { scopedBridge } from "@/lib/effect-bridge";
import { awaitModal } from "@/lib/effect-modal";
import * as m from "@/lib/i18n/generated/messages";
import { ObsidianApp } from "@/lib/obsidian-app";
import { Vault } from "@/lib/obsidian-vault";
import { PluginHost } from "@/lib/plugin-host";
import { executeBatchRun, modalRunner } from "@/services/batch-run";
import { getProfileBinding } from "@/services/profile/bindings";
import { PluginSettings } from "@/services/settings/service";
import { BatchModal } from "@/views/batch-modal";

import { LinkFolderModal } from "./folder-modal";
import type { LinkTask } from "./manifest";
import { LinkManifest } from "./manifest";
import type { LinkNotesServices } from "./scan";
import { notesInFolder, scanFolder } from "./scan";
import { linkNote } from "./write";

export class LinkNotes extends Context.Service<
  LinkNotes,
  { readonly open: Effect.Effect<void> }
>()("zotlit/notes/LinkNotes") {}

export const layerLinkNotesCommand: Layer.Layer<
  never,
  never,
  PluginHost | LinkNotes
> = Layer.effectDiscard(
  Effect.gen(function* () {
    const host = yield* PluginHost;
    const linkNotes = yield* LinkNotes;
    const bridge = yield* scopedBridge;
    yield* host.addCommand({
      id: "link-existing-notes",
      name: m.command_link_existing_notes_name(),
      callback: () => bridge.runAndForget(linkNotes.open),
    });
  }),
);

export const layerLinkNotes: Layer.Layer<
  LinkNotes,
  never,
  ObsidianApp | PluginSettings | LinkNotesServices
> = Layer.effect(
  LinkNotes,
  Effect.gen(function* () {
    const app = yield* ObsidianApp;
    const settings = yield* PluginSettings;
    const context = yield* Effect.context<LinkNotesServices>();
    const bridge = yield* scopedBridge;
    const { run } = yield* modalRunner<LinkNotesServices>(bridge);
    const vault = yield* Vault;
    const openBatch = (folder: string, total: number) => {
      let manifest: LinkManifest | undefined;
      new BatchModal(app, {
        text: {
          title: m.link_notes_title(),
          loadingLabel: m.link_notes_loading_label(),
          loadFailed: m.link_notes_load_failed(),
          runFailed: m.link_notes_run_failed(),
          progressLabel: m.link_notes_progress_label(),
          progressWarning: m.link_notes_progress_warning(),
          confirmIntro: (counts) =>
            counts.actionable > 0
              ? m.link_notes_confirm_intro({ count: counts.actionable })
              : m.link_notes_confirm_none(),
          get confirmButton() {
            return m.link_notes_confirm_button({
              count: manifest?.tasks.length ?? 0,
            });
          },
          runSummary: (result, state) => {
            const counts = {
              linked: result.updated,
              alreadyLinked: manifest!.alreadyLinked,
              skipped: manifest!.skipped + result.skipped,
              failed: result.failed,
            };
            return state.cancelled || state.aborted
              ? m.link_notes_summary_cancelled(counts)
              : m.link_notes_summary(counts);
          },
        },
        total,
        onClassify: (controls) =>
          run(
            scanFolder(folder).pipe(
              Effect.map((scan) => {
                manifest = new LinkManifest(scan);
                controls.onProgress(total);
                return manifest;
              }),
            ),
            controls.signal,
          ),
        onRun: (controls) =>
          run(
            executeBatchRun({
              tasks: manifest!.tasks,
              controls,
              concurrency: 1,
              run: (task: LinkTask) =>
                Effect.gen(function* () {
                  const file = yield* vault.getFileByPath(task.notePath);
                  if (!file) return "skipped" as const;
                  const linked = yield* linkNote(file, task.indexedKey);
                  return linked ? ("updated" as const) : ("skipped" as const);
                }).pipe(Effect.provideService(Vault, vault)),
            }),
          ),
      }).open();
    };
    return LinkNotes.of({
      open: Effect.gen(function* () {
        const current = yield* settings.current;
        const folder = yield* awaitModal<string | null>((settle) => {
          const modal = new LinkFolderModal(
            app,
            getProfileBinding(current, "note.literature-folder"),
            settle,
          );
          modal.open();
          return modal;
        });
        if (folder === null) return;
        const files = yield* notesInFolder(folder);
        openBatch(folder, files.length);
      }).pipe(
        Effect.withSpan("LinkNotes.open"),
        Effect.provideContext(context),
      ),
    });
  }),
);
