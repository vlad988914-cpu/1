import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { stylePages } from "../scripts/style-pages.mjs";

test("SEO template gains only one stylesheet and other documents stay unchanged", t => {
  const dir = mkdtempSync(join(tmpdir(), "tm-theme-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const originals = new Map();
  for (const route of ["katalog", "katalog/ekskavatory", "orenda", "orenda/ekskavator-mykolaiv", "roboty", "budmaterialy"]) {
    const source = readFileSync(new URL(`../public/${route}/index.html`, import.meta.url), "utf8");
    mkdirSync(join(dir, route), { recursive: true });
    const path = join(dir, route, "index.html");
    originals.set(path, source);
    writeFileSync(path, source);
  }
  mkdirSync(join(dir, "other"));
  const other = join(dir, "other/index.html");
  writeFileSync(other, "<head></head>");
  stylePages(dir);
  stylePages(dir);
  assert.equal(readFileSync(other, "utf8"), "<head></head>");
  for (const [path, source] of originals) {
    const output = readFileSync(path, "utf8");
    assert.match(output, /<style id="tm-graphite">[^<]*--tm-amber: #ffb630/);
    assert.equal(output.replace(/<style id="tm-graphite">[^<]*<\/style>/, ""), source);
  }
});
