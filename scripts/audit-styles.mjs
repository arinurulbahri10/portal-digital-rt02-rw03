import fs from "node:fs";
import path from "node:path";
import postcss from "postcss";

const root = process.cwd();
const sourceDir = path.join(root, "src");
const stylesDir = path.join(sourceDir, "styles");
const entryPath = path.join(sourceDir, "main.tsx");
const legacyPath = path.join(sourceDir, "index.css");
const tokenPath = path.join(stylesDir, "design-tokens.css");

const errors = [];
const warnings = [];
const entry = fs.readFileSync(entryPath, "utf8");
const importPattern = /import\s+["']([^"']+\.css)["'];?/g;
const imports = [...entry.matchAll(importPattern)].map((match) => match[1]);
const resolvedImports = imports.map((specifier) => path.resolve(sourceDir, specifier));

if (new Set(imports).size !== imports.length) {
  errors.push("src/main.tsx contains duplicate CSS imports.");
}

for (const [index, filePath] of resolvedImports.entries()) {
  if (!fs.existsSync(filePath)) {
    errors.push(`CSS import does not exist: ${imports[index]}`);
  }
}

const importedStyles = new Set(resolvedImports.map((filePath) => path.resolve(filePath)));
const styleFiles = fs.readdirSync(stylesDir, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith(".css"))
  .map((entry) => path.join(stylesDir, entry.name));

for (const filePath of styleFiles) {
  if (!importedStyles.has(path.resolve(filePath))) {
    errors.push(`Stylesheet is not imported by src/main.tsx: ${path.relative(root, filePath)}`);
  }
}

for (const filePath of [...styleFiles, legacyPath]) {
  const css = fs.readFileSync(filePath, "utf8");
  try {
    postcss.parse(css, { from: path.relative(root, filePath) });
  } catch (error) {
    errors.push(`CSS parse error in ${path.relative(root, filePath)}: ${error.message}`);
  }
}

const legacyCss = fs.readFileSync(legacyPath, "utf8");
if (/--portal-[\w-]+\s*:/.test(legacyCss)) {
  errors.push("Legacy src/index.css defines --portal-* tokens; move token ownership to src/styles/design-tokens.css.");
}

const tokenCss = fs.readFileSync(tokenPath, "utf8");
if (!/--portal-font-family\s*:/.test(tokenCss)) {
  errors.push("The shared token file is missing the required --portal-font-family token.");
}

const requiredOrder = [
  "./styles/foundation.css",
  "./styles/shell-layout.css",
  "./index.css",
  "./styles/shell-overrides.css",
  "./styles/design-tokens.css",
  "./styles/typography.css",
  "./styles/mobile-layout.css",
  "./styles/icons.css",
  "./styles/billing-period-form.css",
  "./styles/desktop-layout.css",
  "./styles/isolated-component-layout.css",
];
const positions = requiredOrder.map((specifier) => imports.indexOf(specifier));
if (positions.some((position) => position < 0) || positions.some((position, index) => index > 0 && position <= positions[index - 1])) {
  errors.push("The protected CSS import order in src/main.tsx has changed. Review cascade dependencies before changing it.");
}

console.log(`CSS architecture audit: ${styleFiles.length + 1} stylesheets parsed, ${imports.length} CSS imports found.`);
for (const warning of warnings) console.warn(`WARN: ${warning}`);
for (const error of errors) console.error(`ERROR: ${error}`);

if (errors.length > 0) {
  process.exitCode = 1;
} else {
  console.log("CSS architecture checks passed.");
}
