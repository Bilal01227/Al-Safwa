import { readFile, stat } from "node:fs/promises";
const feedPath = "dist/feeds/google-shopping.xml";
const reportPath = "dist/feeds/google-shopping-report.json";
const [feed, reportText, info] = await Promise.all([readFile(feedPath, "utf8"), readFile(reportPath, "utf8"), stat(feedPath)]);
const report = JSON.parse(reportText);
if (!feed.startsWith('<?xml version="1.0" encoding="UTF-8"?>') ||
    !feed.includes('<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">') ||
    !feed.includes("<channel>") || !feed.includes("</channel>") || !feed.includes("</rss>")) {
  throw new Error("Google Shopping RSS feed is missing required XML structure.");
}
const itemCount = (feed.match(/<item>/g) || []).length;
if (itemCount !== report.includedProducts) throw new Error("Google Shopping feed item count does not match its report.");
if (info.size < 100) throw new Error("Google Shopping feed is unexpectedly small.");
console.log("Verified Google Shopping feed:", itemCount, "eligible products; total active:", report.totalActiveProducts);
