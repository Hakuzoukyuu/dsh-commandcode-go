import test from "node:test";
import assert from "node:assert/strict";

/**
 * Smoke-renders the browser bundle with a tiny React stand-in. This catches
 * render-path typos and slot wiring without a browser; the real visual check
 * happens in the running Web GUI after a Host restart.
 */

function fakeReact(values = {}) {
  let index = 0;
  const Fragment = Symbol("Fragment");
  const refs = [];
  const slots = [];
  const useState = (initial) => {
    const at = index++;
    const value = at in values ? values[at] : typeof initial === "function" ? initial() : initial;
    return [value, () => {}];
  };
  const useRef = (initial) => {
    index++;
    const ref = { current: initial };
    refs.push(ref);
    return ref;
  };
  const useCallback = (callback) => {
    index++;
    return callback;
  };
  const useEffect = () => {
    index++;
  };
  const createElement = (type, props, ...children) => {
    if (type === Fragment) return { kind: "fragment", children };
    if (typeof type === "function") {
      return type({ ...(props || {}), children });
    }
    if (typeof type === "string") {
      slots.push(typeof props?.className === "string" ? props.className : type);
      return { kind: type, props: props || {}, children };
    }
    return { kind: "component", props: props || {}, children };
  };
  return {
    React: { createElement, useState, useEffect, useRef, useCallback, Fragment },
    hookIndex: () => index,
    classNames: () => slots,
  };
}

function installWindow() {
  const storage = new Map();
  const captured = { options: null };
  globalThis.window = {
    innerWidth: 1280,
    innerHeight: 800,
    localStorage: {
      getItem: (key) => (storage.has(key) ? storage.get(key) : null),
      setItem: (key, value) => storage.set(key, String(value)),
    },
    addEventListener() {},
    removeEventListener() {},
    setInterval: () => 0,
    clearInterval() {},
    requestAnimationFrame: () => 0,
    cancelAnimationFrame() {},
    __ModuleLoader__: {
      load(options) {
        captured.options = options;
      },
    },
  };
  return captured;
}

function sampleView() {
  return {
    ok: true,
    widgetEnabled: true,
    refreshSeconds: 60,
    generatedAt: "2026-11-08T17:04:52.660Z",
    account: { name: "Hakuzoukyuu", userName: "exblowa4k5", email: null, org: null },
    plan: {
      id: "individual-go-v1",
      name: "Go",
      monthlyCredits: 10,
      status: "active",
      cancelAtPeriodEnd: true,
      currentPeriodStart: "2026-11-07T14:15:18.000Z",
      currentPeriodEnd: "2026-12-07T14:15:18.000Z",
      daysLeft: 29,
    },
    credits: {
      monthlyRemaining: 9.8699538,
      purchasedRemaining: 0,
      freeRemaining: 0,
      totalRemaining: 9.8699538,
      totalPool: 10,
      used: 0.1300462,
      usagePercent: 1.300462,
    },
    windows: {
      limited: true,
      fiveHour: { used: 0, cap: 3, exceeded: false, percent: 0, resetAt: null, resetInMs: null },
      weekly: { used: 0.13, cap: 6, exceeded: false, percent: 2.16, resetAt: 1794689090588, resetInMs: 531597928 },
    },
    usage: {
      totalCost: 0.13,
      totalTokens: 4142547,
      totalTokensIn: 4115920,
      totalTokensOut: 26627,
      requests: 55,
      successRate: 0.98,
    },
    links: {
      billing: "https://commandcode.ai/exblowa4k5/settings/billing",
      usage: "https://commandcode.ai/exblowa4k5/settings/usage",
    },
  };
}

function textOf(node) {
  if (node === null || node === undefined || node === false) return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join(" ");
  if (typeof node !== "object") return "";
  const props = node.props || {};
  const own = Object.values(props)
    .filter((value) => typeof value === "string" || typeof value === "number")
    .map(String);
  return own.concat(textOf(node.children)).join(" ");
}


function nodesOf(node, predicate) {
  if (Array.isArray(node)) return node.flatMap((child) => nodesOf(child, predicate));
  if (!node || typeof node !== "object") return [];
  return (predicate(node) ? [node] : []).concat(nodesOf(node.children, predicate));
}

function byClass(tree, name) {
  return nodesOf(tree, (node) => node.props?.className?.split(" ").includes(name));
}

function assertFinitePosition(tree) {
  const [root] = byClass(tree, "ccu-root");
  assert.ok(root, "usage overlay must render");
  for (const coordinate of [root.props.style.left, root.props.style.top]) {
    assert.match(coordinate, /^-?\d+(?:\.\d+)?px$/);
    assert.ok(Number.isFinite(Number.parseFloat(coordinate)), coordinate);
  }
}

test("widget without saved preferences starts at finite default coordinates", async () => {
  const { registration } = await render({ 3: sampleView(), 5: false });
  const tree = registration.component();
  assertFinitePosition(tree);
  assert.deepEqual(byClass(tree, "ccu-root")[0].props.style, { left: "984px", top: "96px" });
});

for (const [name, raw] of [
  ["malformed JSON", "{broken"],
  ["null preferences", "null"],
  ["invalid coordinate types", '{"x":"oops","y":{},"collapsed":"yes","page":"invalid"}'],
  ["nonfinite coordinates", '{"x":1e999,"y":-1e999}'],
]) {
  test("widget renders with " + name, async () => {
    const { registration } = await render({ 3: sampleView(), 5: false }, (browser) => {
      browser.localStorage.setItem("dsh-commandcode-go:usage-window:v1", raw);
    });
    const tree = registration.component();
    assertFinitePosition(tree);
    assert.equal(byClass(tree, "ccu-amount")[0].children[0], "$9.87");
  });
}

test("widget still renders when localStorage is unavailable", async () => {
  const { registration } = await render({ 3: sampleView(), 5: false }, (browser) => {
    delete browser.localStorage;
  });
  assertFinitePosition(registration.component());
});

function mixedBalanceView() {
  const view = sampleView();
  view.credits = {
    ...view.credits,
    monthlyRemaining: 7.5,
    purchasedRemaining: 42.25,
    freeRemaining: 3,
    totalRemaining: 52.75,
    totalPool: 100,
    used: 47.25,
    usagePercent: 47.25,
  };
  view.windows.fiveHour = { ...view.windows.fiveHour, used: 0.75, percent: 25 };
  view.windows.weekly = { ...view.windows.weekly, used: 3.6, percent: 60 };
  return view;
}

test("API page shows purchased balance separately and hides subscription windows", async () => {
  const { registration } = await render({ 3: mixedBalanceView(), 5: false, 10: "api" });
  const tree = registration.component();
  const body = byClass(tree, "ccu-body")[0];
  const text = textOf(body);
  assert.equal(byClass(tree, "ccu-amount")[0].children[0], "$42.25");
  assert.ok(text.includes("API 购买额度剩余"), text);
  assert.ok(text.includes("赠送额度（另计）"), text);
  assert.ok(text.includes("$3.00"), text);
  assert.ok(!text.includes("$52.75"), text);
  assert.ok(!text.includes("$7.50"), text);
  assert.ok(!text.includes("5 小时窗口"), text);
  assert.ok(!text.includes("每周窗口"), text);
  assert.equal(nodesOf(body, (node) => node.props?.role === "progressbar").length, 0);
});

test("subscription mini widget shows subscription percent and short upper / long lower SVG bars", async () => {
  const { registration } = await render({ 2: true, 3: mixedBalanceView(), 5: false, 10: "subscription" });
  const tree = registration.component();
  assert.equal(byClass(tree, "ccu-bubble-core")[0].children[0], "25%");
  const bubble = byClass(tree, "ccu-bubble")[0];
  assert.ok(bubble.props.title.includes("订阅剩余 $7.50"), bubble.props.title);
  assert.ok(!bubble.props.title.includes("$42.25"), bubble.props.title);
  const [svg] = byClass(tree, "ccu-mini-bars");
  assert.equal(svg.kind, "svg");
  const bars = nodesOf(svg, (node) => node.kind === "g");
  assert.equal(bars.length, 2);
  const geometry = bars.map((bar) => {
    const paths = nodesOf(bar, (node) => node.kind === "path");
    assert.equal(paths.length, 2, "each bar has a track and remaining segment");
    assert.equal(paths[0].props.d, paths[1].props.d);
    return paths[0].props.d.match(/-?\d+(?:\.\d+)?/g).map(Number);
  });
  const [upper, lower] = geometry;
  for (const arc of geometry) {
    assert.deepEqual(arc.slice(2, 5), [24, 24, 0]);
    for (const [x, y] of [[arc[0], arc[1]], [arc[7], arc[8]]]) {
      assert.ok(Math.abs(Math.hypot(x - 32, y - 32) - 24) < 0.001);
    }
  }
  assert.deepEqual(upper.slice(5, 7), [0, 1], "upper arc takes the short path");
  assert.deepEqual(lower.slice(5, 7), [1, 1], "lower arc takes the long path");
  const segments = nodesOf(svg, (node) => node.kind === "path" && node.props.pathLength === 100);
  assert.deepEqual(segments.map((node) => node.props.strokeDasharray), ["75 100", "40 100"]);
  assert.deepEqual(segments.map((node) => node.props.strokeDashoffset), [-25, -60]);
});

test("API mini widget shows purchased amount without subscription SVG bars", async () => {
  const { registration } = await render({ 2: true, 3: mixedBalanceView(), 5: false, 10: "api" });
  const tree = registration.component();
  assert.equal(byClass(tree, "ccu-bubble-core")[0].children[0], "$42.25");
  assert.equal(byClass(tree, "ccu-bubble")[0].props.title, "API 剩余 $42.25");
  assert.equal(byClass(tree, "ccu-mini-bars").length, 0);
});

let renderSeq = 0;

async function render(values, configureWindow = () => {}) {
  const captured = installWindow();
  configureWindow(window);
  await import(`../client.js?smoke=${++renderSeq}`);
  assert.ok(captured.options, "bundle did not call __ModuleLoader__.load");
  assert.equal(captured.options.id, "dsh-commandcode-go");

  const fake = fakeReact(values);
  const moduleExports = captured.options.factory((specifier) => {
    assert.equal(specifier, "react");
    return fake.React;
  });
  assert.deepEqual(moduleExports.inject, ["slots"]);

  const registrations = new Map();
  let owner = null;
  const ctx = {
    slots: {
      inject(name, callback) {
        owner = name;
        callback();
      },
      register(options, component) {
        registrations.set(owner, { options, component });
        return () => {};
      },
    },
  };
  moduleExports.apply(ctx);
  assert.ok(registrations.has("shell.overlay"), "apply did not register the overlay entry");
  assert.ok(registrations.has("settings.section"), "apply did not register the settings page");
  const registration = registrations.get("shell.overlay");
  assert.equal(registration.options.name, "shell.overlay");
  assert.equal(registration.options.id, "commandcode-usage");
  const settings = registrations.get("settings.section");
  assert.equal(settings.options.name, "settings.section");
  assert.equal(settings.options.id, "commandcode");
  assert.equal(settings.options.label, "Command Code");
  return { registration, settings, fake };
}

test("client bundle registers one shell.overlay entry", async () => {
  const { registration } = await render({ 5: true });
  const tree = registration.component();
  assert.equal(tree.kind, "fragment");
  assert.ok(textOf(tree).includes("Command Code"));
});

test("client bundle renders credits, windows and the billing link", async () => {
  const { registration, fake } = await render({
    3: sampleView(),
    5: false,
  });
  const tree = registration.component();
  const text = textOf(tree);
  assert.ok(text.includes("$9.87"), text);
  assert.ok(text.includes("剩余 / $10.00"), text);
  assert.ok(text.includes("5 小时窗口"), text);
  assert.ok(text.includes("每周窗口"), text);
  assert.ok(text.includes("查看账单与用量"), text);
  assert.ok(text.includes("https://commandcode.ai/exblowa4k5/settings/billing"), text);
  assert.ok(fake.classNames().some((name) => name.includes("ccu-root")));
});

test("client bundle renders an error with a retry action", async () => {
  const { registration } = await render({
    3: null,
    4: "无法连接 Command Code：boom",
    5: false,
  });
  const text = textOf(registration.component());
  assert.ok(text.includes("无法连接 Command Code：boom"), text);
  assert.ok(text.includes("重新获取"), text);
});

test("client bundle hides itself when the widget config is off", async () => {
  const view = { ...sampleView(), widgetEnabled: false };
  const { registration } = await render({ 3: view, 5: false });
  assert.equal(registration.component(), null);
});

function sampleSettings() {
  return {
    ok: true,
    revision: 3,
    key: { source: "cli", set: true },
    values: {
      plan: "individual-go",
      usageWidget: true,
      usageRefreshSeconds: 60,
      models: [],
      hiddenModels: [],
    },
    plans: ["individual-go"],
    catalog: {
      version: "v-test",
      total: 2,
      visible: 2,
      models: [
        { id: "gpt-6-luna", name: "GPT-6 Luna", image: true },
        { id: "deepseek/deepseek-v4-flash", name: "DeepSeek V4 Flash", image: false },
      ],
    },
  };
}

test("settings page shows key state, catalog and selection count", async () => {
  const { settings } = await render({
    0: sampleSettings(),
    1: new Set(),
    2: false,
  });
  const text = textOf(settings.component());
  assert.ok(text.includes("API Key"), text);
  assert.ok(text.includes("模型选择器展示"), text);
  assert.ok(text.includes("显示 2 / 2 个模型"), text);
  assert.ok(text.includes("GPT-6 Luna"), text);
  assert.ok(text.includes("deepseek/deepseek-v4-flash"), text);
  assert.ok(text.includes("CLI 登录文件"), text);
});

test("settings page shows a loading state before the payload arrives", async () => {
  const { settings } = await render({ 2: true });
  const text = textOf(settings.component());
  assert.ok(text.includes("正在读取设置"), text);
});
