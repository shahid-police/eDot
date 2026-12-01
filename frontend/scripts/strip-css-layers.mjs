// Unwraps every top-level `@layer <name> { ... }` block in a compiled CSS file into plain,
// unlayered rules (keeping their content, dropping the wrapper), and removes bare layer-order
// statements like `@layer properties;`.
//
// Why: the admin bundle is compiled by the standalone Tailwind CLI, which always wraps its output
// in named CSS cascade layers (`@layer theme { ... }`, `@layer utilities { ... }`). Per the CSS
// Cascade spec, ANY rule inside a named layer loses to ANY rule that isn't in a layer at all,
// regardless of selector specificity or source order. The storefront's prebuilt Bootstrap CSS
// (public/css/bootstrap.min.css, pulled in globally via main.scss) is plain, unlayered CSS - so
// with Tailwind's layers left in place, Bootstrap's base element rules silently beat every admin
// utility class that touches the same property on the same element (this is what caused the
// oversized headings and the sidebar nav items running inline instead of stacking). Since the
// storefront's CSS can't be touched to add layers of its own, the fix on this side is to strip
// the layer wrappers so the admin utilities compete on normal specificity + source order instead,
// where their class selectors reliably win against Bootstrap's broader element/type selectors.
import { readFileSync, writeFileSync } from "node:fs";

const filePath = process.argv[2];
if (!filePath) {
  console.error("Usage: node strip-css-layers.mjs <path-to-css-file>");
  process.exit(1);
}

let css = readFileSync(filePath, "utf8");

// Drop bare layer-order statements, e.g. `@layer properties;` or `@layer theme, base, utilities;`
css = css.replace(/@layer\s+[\w\s,.-]+;/g, "");

// Repeatedly unwrap the first remaining `@layer <name> {` block by finding its matching `}` via
// brace-depth counting (safe for minified, single-line CSS where regex can't scope reliably).
function unwrapNextLayer(input) {
  const match = /@layer\s+[\w-]+\s*\{/.exec(input);
  if (!match) return null;

  const openBraceIndex = match.index + match[0].length - 1;
  let depth = 1;
  let i = openBraceIndex + 1;
  for (; i < input.length && depth > 0; i++) {
    if (input[i] === "{") depth++;
    else if (input[i] === "}") depth--;
  }
  const closeBraceIndex = i - 1;

  const before = input.slice(0, match.index);
  const inner = input.slice(openBraceIndex + 1, closeBraceIndex);
  const after = input.slice(closeBraceIndex + 1);
  return before + inner + after;
}

let next;
while ((next = unwrapNextLayer(css)) !== null) {
  css = next;
}

writeFileSync(filePath, css);
