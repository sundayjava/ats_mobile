// Rebuilds src/content/pages from the website's own pages. Needs `npm i --no-save cheerio`. Run: node scripts/pages.mjs (PAGES_BASE=http://localhost:3000 to read a local copy of the site)
import * as cheerio from "cheerio";
import { mkdirSync, writeFileSync } from "node:fs";

const OUT = new URL("../src/content/pages/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const decodeEmail = (hex) => {
  const key = parseInt(hex.slice(0, 2), 16);
  let s = "";
  for (let i = 2; i < hex.length; i += 2) s += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ key);
  return s;
};

function runsOf($, el) {
  const runs = [];
  const push = (text, fmt) => { if (text) runs.push({ text, ...fmt }); };
  const visit = (node, fmt) => {
    if (node.type === "text") return push(node.data.replace(/\s+/g, " "), fmt);
    if (node.type !== "tag") return;
    const $n = $(node);
    const tag = node.name;
    if (tag === "script" || tag === "svg") return;
    if (tag === "br") return push(" ", fmt);
    let next = fmt;
    if (tag === "strong" || tag === "b") next = { ...fmt, bold: true };
    if (tag === "em" || tag === "i") next = { ...fmt, italic: true };
    if (tag === "a") {
      const cf = $n.attr("data-cfemail") ?? $n.find("[data-cfemail]").attr("data-cfemail");
      if (cf) { const mail = decodeEmail(cf); return push(mail, { ...fmt, href: `mailto:${mail}` }); }
      let href = $n.attr("href");
      if (href?.startsWith("/cdn-cgi/l/email-protection#")) { href = decodeEmail(href.split("#")[1]).replace(/&amp;/g, "&"); if (!/^mailto:/.test(href)) href = `mailto:${href}`; }
      if (href) next = { ...next, href };
    }
    for (const c of node.children ?? []) visit(c, next);
  };
  for (const c of el.children ?? []) visit(c, {});
  // tidy: merge neighbours with the same format, trim the ends
  const merged = [];
  for (const r of runs) {
    const last = merged[merged.length - 1];
    if (last && !!last.bold === !!r.bold && !!last.italic === !!r.italic && last.href === r.href) last.text += r.text;
    else merged.push({ ...r });
  }
  if (merged.length) { merged[0].text = merged[0].text.replace(/^\s+/, ""); merged[merged.length - 1].text = merged[merged.length - 1].text.replace(/\s+$/, ""); }
  return merged.filter((r) => r.text.length);
}

async function convert(slug) {
  const html = await (await fetch(`${process.env.PAGES_BASE ?? "https://www.alltimescores.com"}/en/${slug}`)).text();
  const $ = cheerio.load(html);
  const main = $("main").first();
  const page = { slug, title: "", updated: null, blocks: [] };
  const walk = (node) => {
    if (node.type !== "tag") return;
    const tag = node.name;
    if (["script", "nav", "svg", "form", "style", "button", "footer"].includes(tag)) return;
    const runs = () => runsOf($, node);
    const text = () => runs().map((r) => r.text).join("").trim();
    if (tag === "h1") { page.title = text(); return; }
    if (tag === "h2" || tag === "h3") { const t = text(); if (t) page.blocks.push({ type: "h", level: tag === "h2" ? 2 : 3, text: t }); return; }
    if (tag === "p") {
      const t = text();
      if (/^Last updated/i.test(t)) { page.updated = t.replace(/^Last updated\s*/i, ""); return; }
      const r = runs(); if (r.length) page.blocks.push({ type: "p", runs: r }); return;
    }
    if (tag === "li") { const r = runs(); if (r.length) page.blocks.push({ type: "li", runs: r }); return; }
    if (tag === "dt") { const r = runs().map((x) => ({ ...x, bold: true })); if (r.length) page.blocks.push({ type: "p", runs: r }); return; }
    if (tag === "dd") { const r = runs(); if (r.length) page.blocks.push({ type: "p", runs: r }); return; }
    for (const c of node.children ?? []) walk(c);
  };
  for (const c of main.get(0).children) walk(c);
  writeFileSync(`${OUT}${slug}.json`, JSON.stringify(page, null, 1) + "\n");
  const links = new Set(); for (const b of page.blocks) for (const r of b.runs ?? []) if (r.href) links.add(r.href);
  console.log(slug, "| title:", page.title, "| updated:", page.updated, "| blocks:", page.blocks.length, "| links:", [...links].join(" "));
}
for (const s of ["about", "privacy", "terms", "cookies", "disclaimer", "contact"]) await convert(s);
