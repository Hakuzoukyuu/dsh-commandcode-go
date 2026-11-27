import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  pickStored,
  readStore,
  storePath,
  writeStore,
} from "../lib/store.js";

test("storePath prefers DSH_HOME", () => {
  assert.equal(storePath({ DSH_HOME: "/tmp/dsh-home" }), "/tmp/dsh-home/dsh-commandcode-go.json");
  assert.ok(storePath({}).endsWith("/.dsh/dsh-commandcode-go.json"));
});

test("pickStored keeps only valid owned fields", () => {
  assert.deepEqual(
    pickStored({
      apiKey: " user_x ",
      hiddenModels: ["a", "a", 3, " b "],
      plan: "individual-go",
      usageWidget: false,
      usageRefreshSeconds: 30,
      unknown: true,
      models: "nope",
    }),
    {
      apiKey: "user_x",
      hiddenModels: ["a", "b"],
      plan: "individual-go",
      usageWidget: false,
      usageRefreshSeconds: 30,
    },
  );
  assert.deepEqual(pickStored({ plan: "bogus", usageRefreshSeconds: 2 }), {});
  assert.deepEqual(pickStored(null), {});
});

test("writeStore merges partial patches and keeps the file private", () => {
  const dir = mkdtempSync(join(tmpdir(), "cc-store-"));
  const file = join(dir, "settings.json");
  try {
    writeStore({ apiKey: "user_secret", hiddenModels: ["a"] }, file);
    writeStore({ hiddenModels: ["b"] }, file);
    assert.deepEqual(readStore(file), { apiKey: "user_secret", hiddenModels: ["b"] });
    const mode = statSync(file).mode & 0o777;
    assert.equal(mode, 0o600);
    const text = readFileSync(file, "utf8");
    assert.ok(text.endsWith("\n"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("readStore tolerates a missing or malformed file", () => {
  const dir = mkdtempSync(join(tmpdir(), "cc-store-"));
  try {
    assert.deepEqual(readStore(join(dir, "missing.json")), {});
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
