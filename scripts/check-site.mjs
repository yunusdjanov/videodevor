import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = process.cwd();
const pages = [
  {
    file: "index.html",
    language: "ru",
    canonical: "https://videodevor.uz/",
  },
  {
    file: "uz/index.html",
    language: "uz",
    canonical: "https://videodevor.uz/uz/",
  },
];

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

for (const page of pages) {
  const html = fs.readFileSync(path.join(root, page.file), "utf8");
  assert(html.includes(`<html lang="${page.language}">`), `${page.file}: wrong document language`);
  assert(html.includes(`<link rel="canonical" href="${page.canonical}"`), `${page.file}: wrong canonical`);
  assert(html.includes('hreflang="ru-UZ" href="https://videodevor.uz/"'), `${page.file}: missing Russian alternate`);
  assert(html.includes('hreflang="uz-UZ" href="https://videodevor.uz/uz/"'), `${page.file}: missing Uzbek alternate`);
  assert(!html.includes("data:image"), `${page.file}: embedded image found`);
  assert(!html.includes('src=""'), `${page.file}: empty image source found`);

  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  assert(new Set(ids).size === ids.length, `${page.file}: duplicate id found`);

  for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    JSON.parse(match[1]);
  }

  for (const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    new vm.Script(match[1], {filename: page.file});
  }

  const assetPaths = new Set(
    [...html.matchAll(/\/assets\/[a-zA-Z0-9._-]+/g)].map((match) => match[0]),
  );
  for (const assetPath of assetPaths) {
    assert(fs.existsSync(path.join(root, assetPath.slice(1))), `${page.file}: missing ${assetPath}`);
  }
}

JSON.parse(fs.readFileSync(path.join(root, "vercel.json"), "utf8"));
JSON.parse(fs.readFileSync(path.join(root, "site.webmanifest"), "utf8"));

const robots = fs.readFileSync(path.join(root, "robots.txt"), "utf8");
const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
assert(robots.includes("https://videodevor.uz/sitemap.xml"), "robots.txt: sitemap is missing");
assert(sitemap.includes("https://videodevor.uz/uz/"), "sitemap.xml: Uzbek URL is missing");
assert(fs.existsSync(path.join(root, "og-image.jpg")), "og-image.jpg is missing");

console.log("Static site checks passed.");
