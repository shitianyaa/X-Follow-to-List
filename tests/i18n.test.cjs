const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

const dir = join(__dirname, "../extension-dist/src");
const context = {};
vm.runInNewContext(readFileSync(join(dir, "i18n.js"), "utf8"), context);
const i18n = context.XI18n;
const CJK = /[\u4e00-\u9fff]/;

test("translates to English and fills placeholders", () => {
  i18n.setLang("en");
  assert.equal(i18n.t("解析名单"), "Parse list");
  assert.equal(i18n.t("导入已选 {0} 人", 3), "Import 3 selected");
});

test("keeps Chinese text and still fills placeholders", () => {
  i18n.setLang("zh");
  assert.equal(i18n.t("导入已选 {0} 人", 3), "导入已选 3 人");
  i18n.setLang("en");
  assert.equal(i18n.t("Suspended"), "Suspended");
});

test("every Chinese UI string has an English translation", () => {
  const missing = new Set();
  for (const file of ["content.js", "account-import.js", "page-hook.js", "job-state.js"]) {
    // Language names stay in their own language in the selector.
    let code = readFileSync(join(dir, file), "utf8").replace('<option value="zh" lang="zh-CN">简体中文</option>', "");
    const check = (_, text) => { if (CJK.test(text) && !(text in i18n.EN)) missing.add(text); return 't("")'; };
    code = code.replace(/\bt\("((?:[^"\\\n]|\\.)*)"/g, check);
    code = code.replace(/"((?:[^"\\\n]|\\.)*)"/g, (_, text) => { if (CJK.test(text) && !(text in i18n.EN)) missing.add(text); return '""'; });
    code = code.replace(/>([^<>"`$]*)</g, (_, text) => { if (CJK.test(text) && !(text.trim() in i18n.EN)) missing.add(text.trim()); return "><"; });
    code.split("\n").forEach((line, i) => { if (CJK.test(line)) missing.add(`${file}:${i + 1} untranslatable: ${line.trim()}`); });
  }
  assert.deepEqual([...missing], []);
});

test("English entries contain text and preserve every placeholder", () => {
  const slots = (value) => (value.match(/\{\d+\}/g) || []).sort();
  for (const [key, value] of Object.entries(i18n.EN)) {
    assert.ok(value.trim() && !CJK.test(value), key);
    assert.deepEqual(slots(value), slots(key), key);
  }
});

function loadLanguage(locale, local) {
  const env = {
    navigator: { language: "en-US" },
    chrome: { i18n: { getUILanguage: () => locale }, storage: { local } }
  };
  vm.runInNewContext(readFileSync(join(dir, "i18n.js"), "utf8"), env);
  return env;
}

test("auto follows the browser UI, including after clearing a manual choice", async () => {
  for (const [locale, saved, preference, lang] of [
    ["zh-TW", undefined, "auto", "zh"],
    ["zh-CN", "en", "en", "en"],
    ["fr", "zh", "zh", "zh"],
    ["ja", "auto", "auto", "en"],
    ["zh", "invalid", "auto", "zh"]
  ]) {
    const { XI18n } = loadLanguage(locale, { get: async () => ({ uiLanguage: saved }) });
    assert.equal(await XI18n.ready, true);
    assert.equal(XI18n.preference, preference);
    assert.equal(XI18n.lang, lang);
  }
});

async function options(local) {
  const env = loadLanguage("zh-CN", local);
  const lang = { disabled: true, addEventListener(event, handler) { this[event] = handler; } };
  const status = {};
  env.document = { getElementById: (id) => ({ lang, status })[id] };
  await vm.runInNewContext(readFileSync(join(dir, "options.js"), "utf8"), env);
  return { lang, status, i18n: env.XI18n };
}

test("options save locally, restore auto and roll back unsuccessful writes", async () => {
  const saved = {};
  const local = { get: async () => saved, set: async (data) => Object.assign(saved, data) };
  const { lang, status, i18n } = await options(local);
  assert.equal(lang.value, "auto");
  lang.value = "en";
  await lang.change();
  assert.equal(saved.uiLanguage, "en");
  assert.equal(i18n.lang, "en");
  lang.value = "auto";
  await lang.change();
  assert.equal(saved.uiLanguage, "auto");
  assert.equal(i18n.lang, "zh");
  local.set = async () => { throw new Error("storage unavailable"); };
  lang.value = "en";
  await lang.change();
  assert.equal(lang.value, "auto");
  assert.equal(lang.disabled, false);
  assert.equal(status.className, "error");
});

test("a failed read leaves browser defaults usable and prevents blind overwrites", async () => {
  const { lang, status, i18n } = await options({ get: async () => { throw new Error("offline"); } });
  assert.equal(lang.disabled, true);
  assert.equal(i18n.lang, "zh");
  assert.equal(status.className, "error");
});

test("recovered jobs retain the source message across language changes", async () => {
  const env = loadLanguage("en", { get: async () => ({}) });
  await env.XI18n.ready;
  vm.runInNewContext(readFileSync(join(dir, "job-state.js"), "utf8"), env);
  const job = env.XListJob.normalizeAfterRestart({ status: "running", queue: [{ status: "in_flight" }] });
  const key = job.queue[0].lastError;
  assert.match(env.XI18n.t(key), /Recovered/);
  env.XI18n.setLang("zh");
  assert.equal(env.XI18n.t(key), "浏览器关闭或页面刷新后自动回收");
});

test("panel language changes follow local settings and refresh only once per switch", async () => {
  let notify;
  const changes = [];
  const env = loadLanguage("zh-CN", {
    get: async () => ({}),
    set: async value => notify({ uiLanguage: { newValue: value.uiLanguage } }, "local")
  });
  env.chrome.storage.onChanged = { addListener(fn) { notify = fn; } };
  const select = { addEventListener(name, handler) { this[name] = handler; } };
  const ui = env.XI18n;
  await ui.ready;
  ui.bindLanguageSelect(select, () => changes.push(ui.lang), saved => assert.ok(saved));
  assert.equal(select.value, "auto");
  select.value = "en";
  await select.change();
  notify({ uiLanguage: { newValue: "zh" } }, "sync");
  assert.equal(select.value, "en");
  notify({ uiLanguage: { newValue: "zh" } }, "local");
  assert.equal(select.value, "zh");
  notify({ uiLanguage: {} }, "local");
  assert.equal(select.value, "auto");
  assert.deepEqual(changes, ["en", "zh"]);
});

test("static panel labels and attributes translate both ways without changing user text", async () => {
  const env = loadLanguage("en", { get: async () => ({}) });
  env.NodeFilter = { SHOW_TEXT: 4 };
  await env.XI18n.ready;
  const label = { nodeValue: "  解析名单 " };
  const nodes = [label];
  const picker = {
    title: "切换语言",
    getAttribute(name) { return this[name] || null; },
    setAttribute(name, value) { this[name] = value; }
  };
  const root = {
    ownerDocument: { createTreeWalker: () => ({ nextNode: () => nodes.shift() }) },
    querySelectorAll: () => [picker]
  };
  const refresh = env.XI18n.translateTree(root);
  assert.equal(label.nodeValue, "  Parse list ");
  assert.equal(picker.title, "Switch language");
  const user = { nodeValue: "解析名单" };
  nodes.push(user);
  env.XI18n.setLang("zh");
  refresh();
  assert.equal(picker.title, "切换语言");
  assert.equal(label.nodeValue, "  解析名单 ");
  env.XI18n.setLang("en");
  refresh();
  assert.equal(label.nodeValue, "  Parse list ");
  assert.equal(user.nodeValue, "解析名单");
});
