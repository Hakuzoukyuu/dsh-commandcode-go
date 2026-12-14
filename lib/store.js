/**
 * Command Code settings file.
 *
 * The plugin row is inserted by its own bundle patch, so it is not a
 * profile-root Loader entry and DSH's settings service refuses to edit it
 * ("No configurable plugin entry"). Keep the dedicated page's values in a
 * small owner-only JSON file under $DSH_HOME instead; the adapter merges this
 * file over its composed plugin config, so env/CLI key fallbacks still apply
 * when the file is empty.
 */

import { chmodSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

import { PLANS, USAGE_TOP_INSET } from "./config.js";

export const STORE_FILE = "dsh-commandcode-go.json";

export function storePath(env = process.env) {
  const home = env.DSH_HOME || join(homedir(), ".dsh");
  return join(home, STORE_FILE);
}

function stringsOnly(value) {
  if (!Array.isArray(value)) return undefined;
  return [...new Set(value.map((item) => (typeof item === "string" ? item.trim() : "")).filter(Boolean))];
}

/** Keep only fields this page owns and that are valid for the current schema. */
export function pickStored(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return {};
  const out = {};
  if (typeof data.apiKey === "string" && data.apiKey.trim()) out.apiKey = data.apiKey.trim();
  const hidden = stringsOnly(data.hiddenModels);
  if (hidden !== undefined) out.hiddenModels = hidden;
  const models = stringsOnly(data.models);
  if (models !== undefined) out.models = models;
  if (typeof data.plan === "string" && PLANS.includes(data.plan)) out.plan = data.plan;
  if (typeof data.usageWidget === "boolean") out.usageWidget = data.usageWidget;
  const seconds = Number(data.usageRefreshSeconds);
  if (Number.isInteger(seconds) && seconds >= 15 && seconds <= 3600) {
    out.usageRefreshSeconds = seconds;
  }
  const inset = data.usageTopInset;
  if (Number.isInteger(inset) && inset >= USAGE_TOP_INSET.min && inset <= USAGE_TOP_INSET.max) {
    out.usageTopInset = inset;
  }
  return out;
}

export function readStore(path = storePath()) {
  try {
    return pickStored(JSON.parse(readFileSync(path, "utf8")));
  } catch {
    return {};
  }
}

/** Merge the patch into the current file; returns the stored values. */
export function writeStore(patch, path = storePath()) {
  const current = readStore(path);
  const next = pickStored({ ...current, ...pickStored(patch) });
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(next, null, 2) + "\n", { mode: 0o600 });
  chmodSync(tmp, 0o600);
  renameSync(tmp, path);
  return next;
}

export function mergeStored(base, stored) {
  if (!stored || Object.keys(stored).length === 0) return base;
  return { ...base, ...stored };
}
