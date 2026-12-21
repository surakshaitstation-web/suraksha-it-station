import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const filter = read("academy/pathway-filters.js");
const pages = [
  "academy/economics/index.html",
  "academy/english-communication/index.html",
  "academy/soft-skills/index.html",
  "academy/life-skills/index.html",
  "academy/notes-assignments/index.html",
  "academy/tests-assessment/index.html"
];

test("all six Academy pathways are configured", () => {
  for (const pathway of ["economics", "english", "soft-skills", "life-skills", "notes", "assessment"]) {
    assert.ok(filter.includes(pathway + ":{") || filter.includes("\'" + pathway + "\':{"), pathway);
  }
});

test("filter fetch includes the fields needed to render actual resources", () => {
  for (const field of ["resource_title", "resource_kind", "resource_url", "description", "chapter_coverage", "board", "level", "course", "subject"]) {
    assert.ok(filter.includes(field), `Missing resource field: ${field}`);
  }
});

test("matching results render resource titles and original clickable URLs", () => {
  assert.match(filter, /function renderResults\(chosen\)/);
  assert.match(filter, /safeUrl\(r\.resource_url\)/);
  assert.match(filter, /Open original resource/);
  assert.match(filter, /target="_blank" rel="noopener noreferrer"/);
});

test("filter no longer relies on matching an already-rendered h3 card title", () => {
  assert.doesNotMatch(filter, /querySelectorAll\(['"]main \.resource['"]\)/);
  assert.doesNotMatch(filter, /rows\.find\(r=>r\.resource_title===title\)/);
});

test("filter only opens safe HTTP and HTTPS resource URLs", () => {
  assert.match(filter, /\['http:',\s*'https:'\]\.includes\(u\.protocol\)/);
});

test("desktop and mobile filter layouts are responsive", () => {
  assert.match(filter, /grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
  assert.match(filter, /@media\(max-width:760px\)[\s\S]*grid-template-columns:1fr/);
  assert.match(filter, /@media\(max-width:420px\)[\s\S]*grid-template-columns:1fr/);
});

test("every affected page loads the new cache-busted filter script", () => {
  for (const path of pages) assert.ok(read(path).includes("/academy/pathway-filters.js?v=3"), path);
});
