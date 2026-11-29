const fs = require('fs');
const path = require('path');
const root = __dirname;
let checked = 0;
let errors = 0;
function walk(dir) {
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    if (item.name === '.git') continue;
    const file = path.join(dir, item.name);
    if (item.isDirectory()) walk(file);
    else if (item.name.endsWith('.html')) check(file);
  }
}
function check(file) {
  const html = fs.readFileSync(file, 'utf8');
  for (const match of html.matchAll(/\b(?:href|src)=["']([^"']+)["']/gi)) {
    const target = match[1].replace(/&amp;/g, '&');
    if (/^(?:https?:|mailto:|tel:|data:)/i.test(target)) continue;
    const [pathname, hash] = target.split('#');
    let dest = path.resolve(path.dirname(file), decodeURIComponent(pathname || path.basename(file)));
    if (fs.existsSync(dest) && fs.statSync(dest).isDirectory()) dest = path.join(dest, 'index.html');
    checked++;
    if (!fs.existsSync(dest)) { console.error(`${path.relative(root, file)}: missing ${target}`); errors++; continue; }
    if (hash && dest.endsWith('.html')) {
      const text = fs.readFileSync(dest, 'utf8');
      const id = decodeURIComponent(hash);
      if (!text.includes(`id="${id}"`) && !text.includes(`id='${id}'`)) { console.error(`${path.relative(root, file)}: missing fragment ${target}`); errors++; }
    }
  }
}
walk(root);
console.log(`Checked ${checked} local links and resources; errors: ${errors}`);
process.exitCode = errors ? 1 : 0;
