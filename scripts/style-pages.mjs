import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Vite copies public/ before writeBundle. Only decorate the generated SEO template.
export function stylePages(dir) {
  const css = ["inter", "palette", "static-graphite", "light-palette", "light-static", "porcelain"].map(name =>
    readFileSync(new URL(`../src/${name}.css`, import.meta.url), "utf8")
  ).join("\n");
  const style = `<style id="tm-graphite">${css}</style>`;
  function visit(folder) {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const path = join(folder, entry.name);
      if (entry.isDirectory()) visit(path);
      else if (entry.isFile() && folder !== dir && entry.name === "index.html") {
        const html = readFileSync(path, "utf8");
        if (!html.includes('class="logo"') || !html.includes('class="w"') ||
            !html.includes("@keyframes orb1") || html.includes('id="tm-graphite"')) continue;
        writeFileSync(path, html.replace("</head>", () => style + "</head>"));
      }
    }
  }
  visit(dir);
}
