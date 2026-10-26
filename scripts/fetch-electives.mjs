// Rebuilds model/data/electives.json from Lakehead's undergraduate calendar (Courses => Course Categories => Type A–E).
// Run once a year when the new calendar is published:
//   node scripts/fetch-electives.mjs [catalogId]
// Without a catalogId it uses the calendar navigator.lakeheadu.ca opens on (the current one; 2026-2027 is 35).
import { execFile } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { promisify } from "node:util";

const BASE = "https://navigator.lakeheadu.ca/Catalog/ViewCatalog.aspx?pageid=viewcatalog&loaduseredits=True";
const OUT = new URL("../model/data/electives.json", import.meta.url);

// curl, not fetch: the calendar server sends an incomplete certificate chain that Node rejects
async function get(url) {
  const { stdout } = await promisify(execFile)("curl", ["-sSfL", url], { maxBuffer: 16 * 1024 * 1024 });
  return stdout;
}

// chapter ids change with every calendar, so each page is found by its link text
function chapterLink(html, linkText) {
  for (const [, chapterId, label] of html.matchAll(/chapterid=(\d+)[^"]*"[^>]*>([^<]+)</g)) {
    if (linkText.test(text(label))) return chapterId;
  }
  throw new Error(`no "${linkText.source}" link found; has the calendar layout changed?`);
}

const CATALOG_ID = process.argv[2] ?? (await get(BASE)).match(/catalogid=(\d+)/)?.[1];
if (!CATALOG_ID) throw new Error("couldn't find the current calendar; pass its catalogId");
const page = (query) => get(`${BASE}&catalogid=${CATALOG_ID}&${query}`);

const text = (html) =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;| /g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

// table cells in the calendar are pasted from Excel: anchors are sometimes malformed and line breaks became commas
function cell(html) {
  const tail = html.replace(/<\/?(?:a|span|p|strong|em|br)\b[^<]*?>/g, "");
  const raw = tail.includes(">") ? tail.slice(tail.lastIndexOf(">") + 1) : tail;
  // "Biological,Anthropology" => line break; "Kinship,,Families" => a real comma, then a line break
  return text(raw.replace(/,(?=[^\s",])/g, " "));
}

// home => Courses => Course Categories, which links to one chapter per Type
const coursesId = chapterLink(await page(""), /^Courses$/);
const categoriesId = chapterLink(await page(`chapterid=${coursesId}`), /Special Categories|Course Categories/);
const categories = await page(`chapterid=${categoriesId}`);
const calendar = text(categories.match(/Lakehead (\d{4}-\d{4})/)?.[0] ?? "");
const typeLinks = [...categories.matchAll(/chapterid=(\d+)[^"]*"[^>]*>\s*Type ([A-E]): ([^<]+)</g)];
if (typeLinks.length !== 5) throw new Error(`expected 5 Type links, found ${typeLinks.length}; has the calendar layout changed?`);

const types = [];
const skipped = [];
for (const [, chapterId, id, name] of typeLinks) {
  const html = await page(`chapterid=${chapterId}`);
  const body = html.slice(html.indexOf("mainLayoutContent_pageTitle"), html.indexOf("Course Calendar", html.indexOf("mainLayoutContent_pageTitle")));
  const description = text(body.replace(/<table[\s\S]*?<\/table>/g, "").replace(/^[^>]*>[^<]*<\/span>/, ""));

  const courses = [];
  for (const [, row] of body.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
    const [code, ...title] = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => cell(m[1])).filter(Boolean);
    const match = code?.match(/^(.+?) (\d{4})$/);
    if (match && title.length) {
      courses.push({ subject: match[1], number: match[2], title: title.join(" ") });
    } else if (code) {
      skipped.push(`Type ${id}: ${[code, ...title].join(" | ")}`);
    }
  }
  types.push({ id, name: text(name), description, courses });
  console.log(`Type ${id}: ${courses.length} courses`);
}

const data = {
  calendar,
  source: `${BASE}&catalogid=${CATALOG_ID}&chapterid=${categoriesId}`,
  retrieved: new Date().toISOString().slice(0, 10),
  types,
};
await writeFile(OUT, JSON.stringify(data, null, 1) + "\n");

if (skipped.length) console.warn(`Skipped rows without a valid course code:\n  ${skipped.join("\n  ")}`);
