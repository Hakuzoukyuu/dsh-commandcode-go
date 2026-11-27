/**
 * Command Code settings page backend.
 *
 * The client page (settings.section) talks to these two routes instead of the
 * generated plugin form: it needs the effective API-key source, the live model
 * catalog, and a way to force a catalog refresh. Writes go through the DSH
 * settings service so the profile patch stays the single source of truth and
 * the plugin keeps reading values through `ctx.settings`.
 */

import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

import { NAMESPACE, PLANS, ROUTE } from "./config.js";

export const SETTINGS_PATH = "/dsh-commandcode-go/settings";
export const MODELS_REFRESH_PATH = "/dsh-commandcode-go/models/refresh";

const MAX_BODY_BYTES = 1024 * 1024;
/**
 * Where the adapter would take the API key from, without reading its value.
 * Mirrors `resolveApiKey`'s order: config → environment → CLI auth file.
 */
export function detectedKeySource(config, env = process.env, exists = existsSync) {
  if (typeof config?.apiKey === "string" && config.apiKey.trim()) return "settings";
  const names = [config?.apiKeyEnv, "CMD_API_KEY", "COMMAND_CODE_API_KEY"]
    .filter((name) => typeof name === "string" && name.trim());
  for (const name of new Set(names)) {
    if (typeof env[name] === "string" && env[name].trim()) return "env";
  }
  const path = env.COMMANDCODE_AUTH_FILE || join(homedir(), ".commandcode", "auth.json");
  try {
    return exists(path) ? "cli" : "none";
  } catch {
    return "none";
  }
}

/** Drop duplicates and ids the current catalog no longer knows. */
export function sanitizeHidden(value, models = []) {
  if (!Array.isArray(value)) return [];
  const known = new Set(models.map((model) => model.id));
  const seen = new Set();
  for (const item of value) {
    if (typeof item !== "string") continue;
    const id = item.trim();
    if (!id || seen.has(id)) continue;
    if (known.size > 0 && !known.has(id)) continue;
    seen.add(id);
  }
  return [...seen];
}

export function hiddenSet(value) {
  return new Set(Array.isArray(value) ? value.filter((id) => typeof id === "string") : []);
}

/** Models shown by the picker: the plan-filtered catalog minus hidden ids. */
export function pickerModels(models, hidden) {
  const skip = hidden instanceof Set ? hidden : hiddenSet(hidden);
  return (Array.isArray(models) ? models : []).filter((model) => !skip.has(model.id));
}

function findDescriptor(settings, namespace) {
  try {
    const list = settings.describe({ redactSecrets: true });
    return Array.isArray(list) ? list.find((item) => item.ns === namespace) ?? null : null;
  } catch {
    return null;
  }
}

function descriptorSecrets(descriptor) {
  if (!Array.isArray(descriptor?.secrets)) return [];
  return descriptor.secrets;
}

export function buildSettingsPayload({
  descriptor = null,
  models = [],
  version = null,
  config,
  now = Date.now(),
}) {
  const hidden = hiddenSet(config?.hiddenModels);
  const source = detectedKeySource(config);
  const secrets = descriptorSecrets(descriptor);
  const apiKeySet =
    source !== "none" ||
    secrets.some((secret) => Array.isArray(secret.path) && secret.path[0] === "apiKey" && secret.set === true);
  return {
    ok: true,
    generatedAt: new Date(now).toISOString(),
    revision: Number.isInteger(descriptor?.revision) ? descriptor.revision : 0,
    key: { source, set: apiKeySet },
    values: {
      plan: config?.plan ?? "individual-go",
      usageWidget: config?.usageWidget !== false,
      usageRefreshSeconds: Number(config?.usageRefreshSeconds) || 60,
      models: Array.isArray(config?.models) ? config.models : [],
      hiddenModels: [...hidden],
    },
    plans: [...PLANS],
    catalog: {
      version: version ?? null,
      total: models.length,
      visible: pickerModels(models, hidden).length,
      models: models.map((model) => ({
        id: model.id,
        name: model.name,
        image: Array.isArray(model.inputModalities) && model.inputModalities.includes("image"),
      })),
    },
  };
}

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "content-length": Buffer.byteLength(payload),
  });
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("请求体过大"), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function parseJson(text) {
  if (!text.trim()) return {};
  try {
    const value = JSON.parse(text);
    if (value === null || typeof value !== "object" || Array.isArray(value)) {
      throw new Error("请求体必须是 JSON 对象");
    }
    return value;
  } catch (error) {
    throw Object.assign(new Error(`无法解析请求体：${error.message}`), { status: 400 });
  }
}

function wantsJson(req) {
  const type = String(req.headers?.["content-type"] || "").toLowerCase();
  return type.includes("application/json");
}

/**
 * Build the Node HTTP handler shared by both routes. `ctx` is the plugin
 * context (settings + emit), so writes use the same live service the adapter
 * reads.
 */
export function createSettingsHandler({
  ctx,
  getConfig,
  catalog,
  logger,
  settings = ctx?.settings,
  namespace = NAMESPACE,
  provider = ROUTE,
} = {}) {
  if (!settings || typeof settings.update !== "function") {
    throw new Error("Settings service is unavailable");
  }

  async function payload() {
    const config = getConfig();
    const models = await catalog.list({ plan: config.plan });
    return buildSettingsPayload({
      descriptor: findDescriptor(settings, namespace),
      models,
      version: catalog.version?.() ?? null,
      config,
    });
  }

  async function applyPatch(body) {
    const current = getConfig();
    const patch = {};
    let touchesModels = false;

    if (typeof body.apiKey === "string" && body.apiKey.trim()) {
      patch.apiKey = body.apiKey.trim();
    }
    if (body.hiddenModels !== undefined) {
      const all = await catalog.list({ plan: current.plan });
      const hidden = sanitizeHidden(body.hiddenModels, all);
      if (all.length > 0 && all.every((model) => hidden.includes(model.id))) {
        throw Object.assign(new Error("至少保留一个在模型选择器中展示的模型"), { status: 400 });
      }
      patch.hiddenModels = hidden;
      touchesModels = true;
    }
    if (typeof body.plan === "string" && PLANS.includes(body.plan)) {
      patch.plan = body.plan;
      touchesModels = true;
    }
    if (typeof body.usageWidget === "boolean") {
      patch.usageWidget = body.usageWidget;
    }
    if (body.usageRefreshSeconds !== undefined) {
      const seconds = Number(body.usageRefreshSeconds);
      if (!Number.isInteger(seconds) || seconds < 15 || seconds > 3600) {
        throw Object.assign(new Error("刷新间隔必须是 15–3600 的整数秒"), { status: 400 });
      }
      patch.usageRefreshSeconds = seconds;
    }
    if (Object.keys(patch).length === 0) {
      throw Object.assign(new Error("没有可保存的字段"), { status: 400 });
    }

    const descriptor = findDescriptor(settings, namespace);
    const revision = Number.isInteger(body.revision)
      ? body.revision
      : Number.isInteger(descriptor?.revision)
        ? descriptor.revision
        : undefined;
    await settings.update(namespace, patch, revision);
    if (touchesModels) {
      try {
        ctx?.emit?.("llm/models-updated", provider);
      } catch (error) {
        logger?.warn?.("commandcode-go: could not announce model catalog change (%s)", error?.message);
      }
    }
    return { touchesModels, patch };
  }

  return async function handleSettings(req, res) {
    const path = String(req.url || "").split("?")[0];
    const isRefresh = path === MODELS_REFRESH_PATH;
    const isSettings = path === SETTINGS_PATH;
    if (!isRefresh && !isSettings) {
      sendJson(res, 404, { ok: false, error: "not found" });
      return;
    }

    try {
      if (isRefresh) {
        if (req.method !== "POST") {
          sendJson(res, 405, { ok: false, error: "method not allowed" });
          return;
        }
        await catalog.load({ force: true });
        try {
          ctx?.emit?.("llm/models-updated", provider);
        } catch (error) {
          logger?.warn?.("commandcode-go: could not announce model catalog change (%s)", error?.message);
        }
        sendJson(res, 200, await payload());
        return;
      }

      if (req.method === "GET" || req.method === "HEAD") {
        const body = await payload();
        sendJson(res, 200, body);
        return;
      }
      if (req.method !== "POST") {
        sendJson(res, 405, { ok: false, error: "method not allowed" });
        return;
      }
      if (!wantsJson(req)) {
        sendJson(res, 415, { ok: false, error: "content-type must be application/json" });
        return;
      }
      const body = parseJson(await readBody(req));
      await applyPatch(body);
      sendJson(res, 200, await payload());
    } catch (error) {
      const status =
        error?.code === "SETTINGS_CONFLICT" ? 409 : Number(error?.status) || 500;
      if (status >= 500) logger?.warn?.("commandcode-go: settings request failed (%s)", error?.message);
      sendJson(res, status, {
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };
}
