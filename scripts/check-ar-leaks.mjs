import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve("dist/ar");
const targetRoute = "products/perkins-engine-2206a-e13tag2/index.html";
const targetFile = path.join(root, targetRoute);

async function htmlFiles(directory) {
  const output = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) output.push(...await htmlFiles(full));
    else if (entry.isFile() && entry.name.endsWith(".html")) output.push(full);
  }
  return output;
}

function extract(html, expression) {
  return html.match(expression)?.[1]?.replace(/&amp;/g, "&").replace(/&quot;/g, '"').trim() || "";
}
function arabicCount(value) {
  return (String(value).match(/[\u0600-\u06FF]/g) || []).length;
}
function isNoindex(html) {
  return /<meta\s+name="robots"\s+content="noindex,\s*follow/i.test(html);
}

const files = await htmlFiles(root);
const failures = [];
let checkedIndexable = 0;

for (const file of files) {
  const html = await readFile(file, "utf8");
  if (isNoindex(html)) continue;
  checkedIndexable += 1;
  const title = extract(html, /<title>([\s\S]*?)<\/title>/i);
  const description = extract(html, /<meta\s+name="description"\s+content="([^"]*)"/i);
  if (arabicCount(title) < 5) failures.push(path.relative(root, file) + ": indexable title lacks Arabic text");
  if (arabicCount(description) < 20) failures.push(path.relative(root, file) + ": indexable meta description lacks Arabic text");
}

let targetStatus = "MISSING";
try {
  const html = await readFile(targetFile, "utf8");
  const title = extract(html, /<title>([\s\S]*?)<\/title>/i);
  const description = extract(html, /<meta\s+name="description"\s+content="([^"]*)"/i);
  const summaryMatch = html.match(/class="quick-technical-summary"[^>]*>([\s\S]*?)<\/p>/i);
  const summary = summaryMatch?.[1]?.replace(/<[^>]*>/g, " ").trim() || "";
  const status = isNoindex(html) ? "NOINDEX, FOLLOW" : "INDEXABLE";
  targetStatus =
    status +
    ` | title Arabic chars: ${arabicCount(title)} | meta description Arabic chars: ${arabicCount(description)} | visible summary Arabic chars: ${arabicCount(summary)}`;
  if (!isNoindex(html)) failures.push(targetRoute + ": expected untranslated Perkins Arabic route to remain noindex, follow");
  if (arabicCount(title) < 5 || arabicCount(description) < 20 || arabicCount(summary) < 20) {
    failures.push(targetRoute + ": Arabic fallback title, meta description or visible summary is incomplete");
  }
} catch {
  failures.push(targetRoute + ": expected generated Arabic product page was not found");
}

if (failures.length) {
  console.error("Arabic leak check FAILED:");
  for (const failure of failures) console.error(" - " + failure);
  console.error("Perkins route: " + targetStatus);
  process.exitCode = 1;
} else {
  console.log(`Arabic leak check passed: ${checkedIndexable} indexable pages have Arabic titles and meta descriptions; no English-only metadata leaks found.`);
  console.log("Target /ar/" + targetRoute.replace(/\/index\.html$/, "/") + ": " + targetStatus);
}
