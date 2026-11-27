import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";

import { Config, NAMESPACE, ROUTE } from "../lib/config.js";
import {
  MODELS_REFRESH_PATH,
  SETTINGS_PATH,
  buildSettingsPayload,
  createSettingsHandler,
  detectedKeySource,
  pickerModels,
  sanitizeHidden,
} from "../lib/settings.js";

function model(id, name = id) {
  return {
    id,
    name,
    inputModalities: ["text"],
    minimumPlan: "individual-go",
  };
}

function makeReq(method, url, body) {
  const req = new EventEmitter();
  req.method = method;
  req.url = url;
  req.headers = body === undefined ? {} : { "content-type": "application/json" };
  process.nextTick(() => {
    if (body !== undefined) {
      req.emit("data", Buffer.from(typeof body === "string" ? body : JSON.stringify(body)));
    }
    req.emit("end");
  });
  return req;
}

function makeRes() {
  const res = { status: 0, headers: null, body: "" };
  res.writeHead = (status, headers) => {
    res.status = status;
    res.headers = headers;
  };
  res.end = (body) => {
    res.body = body || "";
  };
  return res;
}

function fixture(options = {}) {
  const calls = { list: 0, load: [], update: null, emits: [] };
  const models = options.models ?? [model("alpha", "Alpha"), model("beta", "Beta")];
  const settings = {
    describe: () => [
      {
        ns: NAMESPACE,
        revision: 5,
        secrets: [{ path: ["apiKey"], set: false }],
      },
    ],
    update: async (...args) => {
      calls.update = args;
    },
  };
  const catalog = {
    list: async () => {
      calls.list += 1;
      return models;
    },
    load: async (opts) => {
      calls.load.push(opts);
      return { models };
    },
    version: () => "v-test",
  };
  const ctx = {
    emit: (...args) => calls.emits.push(args),
  };
  const config = Config(options.config ?? {});
  const handler = createSettingsHandler({
    ctx,
    settings,
    catalog,
    getConfig: () => config,
  });
  return { handler, calls, config };
}

async function call(handler, method, url, body) {
  const res = makeRes();
  await handler(makeReq(method, url, body), res);
  return { status: res.status, body: res.body ? JSON.parse(res.body) : null };
}

test("detectedKeySource follows config, env then the CLI auth file", () => {
  assert.equal(
    detectedKeySource({ apiKey: "user_x", apiKeyEnv: "CC_TEST" }, {}, () => true),
    "settings",
  );
  assert.equal(
    detectedKeySource({ apiKey: "", apiKeyEnv: "CC_TEST" }, { CC_TEST: "user_env" }, () => true),
    "env",
  );
  assert.equal(detectedKeySource({ apiKey: "" }, {}, () => true), "cli");
  assert.equal(detectedKeySource({ apiKey: "" }, {}, () => false), "none");
});

test("sanitizeHidden drops duplicates, non-strings and unknown ids", () => {
  const models = [model("a"), model("b")];
  assert.deepEqual(sanitizeHidden(["b", "b", 3, "ghost", " a "], models), ["b", "a"]);
  assert.deepEqual(sanitizeHidden(["stale"], []), ["stale"]);
  assert.deepEqual(sanitizeHidden("nope", models), []);
});

test("pickerModels removes hidden ids", () => {
  const models = [model("a"), model("b"), model("c")];
  assert.deepEqual(pickerModels(models, new Set(["b"])).map((m) => m.id), ["a", "c"]);
  assert.deepEqual(pickerModels(models, ["a", "c"]).map((m) => m.id), ["b"]);
});

test("buildSettingsPayload reports key source, revision and catalog", () => {
  const previous = process.env.COMMANDCODE_AUTH_FILE;
  process.env.COMMANDCODE_AUTH_FILE = "/nonexistent/commandcode-auth.json";
  try {
    const payload = buildSettingsPayload({
      descriptor: { revision: 7, secrets: [{ path: ["apiKey"], set: false }] },
      models: [model("alpha", "Alpha"), model("beta", "Beta")],
      version: "v9",
      config: Config({ plan: "individual-go", hiddenModels: ["beta"] }),
      now: Date.parse("2026-11-27T00:00:00.000Z"),
    });
    assert.equal(payload.ok, true);
    assert.equal(payload.revision, 7);
    assert.equal(payload.key.source, "none");
    assert.equal(payload.key.set, false);
    assert.equal(payload.catalog.total, 2);
    assert.equal(payload.catalog.visible, 1);
    assert.deepEqual(payload.values.hiddenModels, ["beta"]);
    assert.equal(payload.generatedAt, "2026-11-27T00:00:00.000Z");
  } finally {
    if (previous === undefined) delete process.env.COMMANDCODE_AUTH_FILE;
    else process.env.COMMANDCODE_AUTH_FILE = previous;
  }
});

test("GET settings returns the page payload", async () => {
  const { handler } = fixture({ config: { hiddenModels: ["beta"] } });
  const result = await call(handler, "GET", SETTINGS_PATH);
  assert.equal(result.status, 200);
  assert.equal(result.body.ok, true);
  assert.equal(result.body.catalog.total, 2);
  assert.equal(result.body.catalog.visible, 1);
  assert.equal(result.body.revision, 5);
});

test("POST settings persists hidden models and announces the catalog change", async () => {
  const { handler, calls } = fixture();
  const result = await call(handler, "POST", SETTINGS_PATH, {
    hiddenModels: ["alpha"],
    revision: 5,
  });
  assert.equal(result.status, 200);
  assert.equal(result.body.ok, true);
  assert.equal(calls.update[0], NAMESPACE);
  assert.deepEqual(calls.update[1].hiddenModels, ["alpha"]);
  assert.equal(calls.update[2], 5);
  assert.deepEqual(calls.emits.at(-1), ["llm/models-updated", ROUTE]);
});

test("POST settings refuses to hide every model", async () => {
  const { handler, calls } = fixture();
  const result = await call(handler, "POST", SETTINGS_PATH, {
    hiddenModels: ["alpha", "beta"],
  });
  assert.equal(result.status, 400);
  assert.equal(result.body.ok, false);
  assert.equal(calls.update, null);
});

test("POST refresh forces a catalog reload", async () => {
  const { handler, calls } = fixture();
  const result = await call(handler, "POST", MODELS_REFRESH_PATH, {});
  assert.equal(result.status, 200);
  assert.equal(result.body.ok, true);
  assert.deepEqual(calls.load[0], { force: true });
  assert.deepEqual(calls.emits.at(-1), ["llm/models-updated", ROUTE]);
});

test("settings mutations require JSON bodies", async () => {
  const { handler } = fixture();
  const req = makeReq("POST", SETTINGS_PATH, undefined);
  req.headers = { "content-type": "text/plain" };
  const res = makeRes();
  await handler(req, res);
  assert.equal(res.status, 415);
});

test("unknown paths answer 404", async () => {
  const { handler } = fixture();
  const result = await call(handler, "GET", "/dsh-commandcode-go/nope");
  assert.equal(result.status, 404);
});
