const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const vm = require("node:vm");

function find(node, pred, acc = []) {
  if (node == null) return acc;
  if (Array.isArray(node)) {
    for (const child of node) find(child, pred, acc);
    return acc;
  }
  if (typeof node === "object") {
    if (pred(node)) acc.push(node);
    const children = node.props?.children ?? node.children;
    if (children != null) find(children, pred, acc);
  }
  return acc;
}

function fixture() {
  const slots = [];
  const effects = [];
  const values = [];
  let cursor = 0;

  const react = {
    useState(init) {
      const i = cursor++;
      if (!(i in slots)) slots[i] = typeof init === "function" ? init() : init;
      return [slots[i], (v) => { slots[i] = typeof v === "function" ? v(slots[i]) : v; }];
    },
    useRef(value) {
      const i = cursor++;
      return slots[i] ??= { current: value };
    },
    useEffect(fn, deps) {
      const i = cursor++;
      const old = slots[i];
      if (!old || deps.some((value, j) => value !== old.deps[j])) {
        effects.push(() => {
          if (typeof old?.cleanup === "function") old.cleanup();
          slots[i] = { deps, cleanup: fn() };
        });
      }
    },
    createElement(type, props, ...children) {
      return { type, props: { ...props, children: children.length ? children : props?.children } };
    },
  };
  react.default = react;

  function AnimatedValue(value) {
    this.value = value;
    this.setValue = (next) => { this.value = next; };
    values.push(this);
  }
  const Animated = {
    Value: AnimatedValue,
    View: "Animated.View",
    timing: (value, config) => ({
      start(cb) {
        value.setValue(config.toValue);
        cb?.({ finished: true });
      },
    }),
  };

  const output = {};
  const deps = {
    react,
    "react-native": {
      Animated,
      Image: "Image",
      StyleSheet: { create: (s) => s, absoluteFillObject: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } },
      View: "View",
    },
    "../Typography": { Text: "Text" },
    "../../src/constants/brandAssets": { VIBES_LOGO: "LOGO" },
    "../../src/theme/tokens": {
      colors: { bg: { subtle: "subtle", avatarInitials: "init" }, text: { primary: "#111" } },
      radii: { md: 8 },
      textStyles: { heading: {} },
      motion: { modal: { sheetInOpacityDuration: 190 } },
    },
  };

  vm.runInNewContext(
    ts.transpileModule(fs.readFileSync("components/ui/ThumbImage.tsx", "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2020 },
    }).outputText,
    { exports: output, require: (name) => deps[name], React: react },
  );

  let tree;
  function flush() {
    while (effects.length) effects.shift()();
  }
  function render(props) {
    cursor = 0;
    tree = output.default(props);
    flush();
    cursor = 0;
    tree = output.default(props);
    flush();
    return tree;
  }

  return {
    render,
    opacity: () => values[0]?.value,
    photo: () => find(tree, (node) => node.props?.source && typeof node.props.source === "object" && node.props.source.uri)[0],
    logo: () => find(tree, (node) => node.props?.source === "LOGO")[0],
    photos: () => find(tree, (node) => node.props?.source && typeof node.props.source === "object" && node.props.source.uri),
  };
}

test("a photo uri is visible by default over the logo, even if load events never fire", () => {
  const thumb = fixture();
  thumb.render({ uri: "https://cdn.example/facilitator.png" });
  assert.ok(thumb.logo());
  assert.equal(thumb.photo().props.source.uri, "https://cdn.example/facilitator.png");
  assert.equal(thumb.opacity(), 1);
});

test("onLoad and onLoadEnd keep the photo visible; a late onLoadStart must not hide it", () => {
  const thumb = fixture();
  thumb.render({ uri: "https://cdn.example/facilitator.png" });
  const photo = thumb.photo();
  photo.props.onLoad?.();
  assert.equal(thumb.opacity(), 1);
  photo.props.onLoadEnd?.();
  assert.equal(thumb.opacity(), 1);
  // This is the iOS race that left only the Vibes logo: onLoadStart after a cached
  // onLoad, without a second onLoad. Hiding here is a bug.
  if (photo.props.onLoadStart) {
    photo.props.onLoadStart();
    assert.equal(thumb.opacity(), 1, "onLoadStart must not set opacity to 0");
  }
});

test("onError hides the photo and keeps the logo; a new uri shows the photo again", () => {
  const thumb = fixture();
  thumb.render({ uri: "https://cdn.example/bad.png" });
  thumb.photo().props.onError();
  thumb.render({ uri: "https://cdn.example/bad.png" });
  assert.ok(thumb.logo());
  assert.equal(thumb.photos().length, 0);
  assert.equal(thumb.opacity(), 1);
  thumb.render({ uri: "https://cdn.example/ok.png" });
  assert.equal(thumb.photo().props.source.uri, "https://cdn.example/ok.png");
  assert.equal(thumb.opacity(), 1);
});

test("changing uri from null to a url mounts the photo already visible", () => {
  const thumb = fixture();
  thumb.render({ uri: null });
  assert.ok(thumb.logo());
  assert.equal(thumb.photos().length, 0);
  assert.equal(thumb.opacity(), 0);
  thumb.render({ uri: "https://cdn.example/facilitator.png" });
  assert.equal(thumb.photo().props.source.uri, "https://cdn.example/facilitator.png");
  assert.equal(thumb.opacity(), 1);
});
