import "core-js/proposals/explicit-resource-management";
import { BOOTSTRAP_BUNDLE_NAME, MAIN_BUNDLE_NAME } from "./constant";
import type { BootstrapReason } from "./lib/bootstrap-reasons";
import { logToBrowserConsole } from "./lib/zotero-log";
import type { ZotLitZotero as ZotLitZoteroCtor } from "./main";

/**
 * Shape of the `params` object Zotero's plugin loader passes to every
 * bootstrap lifecycle hook. Built in `_callMethod` and forwarded as the
 * first argument of `func.call(scope, params, reason)` — see
 * https://github.com/zotero/zotero/blob/9.0.3/chrome/content/zotero/xpcom/plugins.js#L248-L258.
 * For `onMainWindowLoad` / `onMainWindowUnload`, Zotero additionally merges
 * `{ window }` into the same object via the `extraParams` argument — see
 * https://github.com/zotero/zotero/blob/9.0.3/chrome/content/zotero/xpcom/plugins.js#L106
 * — represented by {@link WindowBootstrapData}.
 *
 * `reason` is one of Zotero's `REASONS` integers — see
 * {@link BootstrapReason} for the full int → symbolic-name map and the
 * dispatch site of each value inside `plugins.js`.
 */
interface BootstrapData {
  id: string;
  version: string;
  rootURI: string;
}

interface WindowBootstrapData extends BootstrapData {
  window: Window;
}

/**
 * Scope object populated by `Services.scriptloader.loadSubScriptWithOptions`.
 * The IIFE wrapper around `main.js` declares `var ZotLitZotero = ...` at its
 * top level (via the Vite/rolldown `output.footer`), and the loader
 * attaches every top-level `var`/`function` declaration of the loaded script
 * onto the explicit `target` we pass.
 *
 * Why an explicit scope object (rather than `this` or no `target`):
 *   - `this` inside `startup({...}, reason)` would be the bootstrap sandbox
 *     global, but TypeScript/ESM output runs in strict mode where the
 *     identity of `this` at the top level depends on how the bundler emits
 *     entry code (Vite IIFE wraps user code in `"use strict"`, where `this`
 *     becomes `undefined` at the module top level after bundling). Passing
 *     `this` from a strict-mode function expression is fine here, but it
 *     couples our loader to a JS-language semantic that future bundler
 *     changes can quietly break.
 *   - Omitting `target` loads the script into the *caller's*
 *     global — i.e. our bootstrap sandbox — polluting it with whatever
 *     bindings the bundle introduces (e.g. a synthetic IIFE-wrapper name).
 *   - An explicit, dedicated scope object isolates the load: only the names
 *     we read (`ZotLitZotero`) leave this function. No accidental sandbox
 *     pollution, and the binding contract is visible in this file.
 */
interface MainScope {
  ZotLitZotero?: typeof ZotLitZoteroCtor;
}

let plugin: InstanceType<typeof ZotLitZoteroCtor> | undefined;

function logBootstrapError(message: string, error: unknown): void {
  const detail =
    error instanceof Error
      ? `[${error.name}] ${error.message}\n${error.stack ?? ""}`
      : String(error);
  const printMessage = `${message}: ${detail}`;
  logToBrowserConsole(printMessage, "error", BOOTSTRAP_BUNDLE_NAME);
  Zotero.debug(printMessage, 1);
}

function loadMain(rootURI: string): typeof ZotLitZoteroCtor {
  const scope: MainScope = Object.create(null) as MainScope;
  Services.scriptloader.loadSubScriptWithOptions(
    `${rootURI}${MAIN_BUNDLE_NAME}`,
    { target: scope, allowUnsafeURL: true },
  );
  const ctor = scope.ZotLitZotero;
  if (!ctor) {
    throw new Error(
      `${MAIN_BUNDLE_NAME} did not expose ZotLitZotero on the load scope — check vite output.footer`,
    );
  }
  return ctor;
}

export function install(_data: BootstrapData, _reason: BootstrapReason): void {}

export function uninstall(
  _data: BootstrapData,
  _reason: BootstrapReason,
): void {}

export function startup(
  { id, version, rootURI }: BootstrapData,
  reason: BootstrapReason,
): void {
  try {
    const ZotLitZotero = loadMain(rootURI);
    plugin = new ZotLitZotero({ id, version, rootURI });
    plugin.startup(reason).catch((error: unknown) => {
      logBootstrapError("ZotLit startup error", error);
    });
  } catch (error: unknown) {
    logBootstrapError("ZotLit startup error", error);
  }
}

export function shutdown(_data: BootstrapData, reason: BootstrapReason): void {
  const current = plugin;
  plugin = undefined;
  current?.shutdown(reason).catch((error: unknown) => {
    logBootstrapError("ZotLit shutdown error", error);
  });
}

export function onMainWindowLoad({ window }: WindowBootstrapData): void {
  plugin?.onMainWindowLoad(window);
}

export function onMainWindowUnload({ window }: WindowBootstrapData): void {
  plugin?.onMainWindowUnload(window);
}

/** Zotero 11 calls this when a library tab of a main window finishes loading. */
export function onLibraryViewLoad({ window }: WindowBootstrapData): void {
  plugin?.onLibraryViewLoad(window);
}
