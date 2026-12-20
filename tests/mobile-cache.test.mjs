import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

test("mobile navigation keeps home separate from catalog and leaves unrelated caches alone", async () => {
  const handlers = {}, deleted = [], pages = new Map();
  const origin = "https://www.tehmaydan.com";
  const cache = { put: (key, value) => pages.set(key, value) };
  let online = true;
  runInNewContext(readFileSync(new URL("../public/sw.js", import.meta.url), "utf8"), {
    URL, location: { origin },
    self: { addEventListener: (k, fn) => { handlers[k] = fn; }, clients: { claim() {} } },
    caches: {
      keys: async () => ["tm-v2", "tm-v3", "other"],
      delete: async key => deleted.push(key),
      open: async () => cache, match: async key => pages.get(key),
    },
    fetch: async req => {
      if (!online) throw new Error("offline");
      return { ok: true, clone: () => new URL(req.url).pathname };
    },
  });
  let result;
  const capture = promise => { result = promise; };
  handlers.activate({ waitUntil: capture });
  await result;
  assert.deepEqual(deleted, ["tm-v2"]);
  const visit = path => {
    handlers.fetch({ request: { method: "GET", url: origin + path, mode: "navigate" }, respondWith: capture });
    return result;
  };
  await visit("/?v=52");
  await visit("/katalog/");
  await visit("/budmaterialy/");
  online = false;
  assert.equal(await visit("/"), "/");
  assert.equal(await visit("/katalog/"), "/katalog/");
  assert.equal(await visit("/budmaterialy/"), "/budmaterialy/");
});
