// Render a markdown document into one standalone page, for the guides to link to.
import { readFileSync, writeFileSync } from 'node:fs';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (s) => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
const cells = (line) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

export function render(markdown, { title, back }) {
  const out = [];
  const lines = markdown.split('\n');
  let table = null, para = [];
  const flush = () => { if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; } };
  const endTable = () => { if (table) { out.push(`</tbody></table>`); table = null; } };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const head = /^(#{1,3})\s+(.*)$/.exec(line);
    const row = line.trim().startsWith('|') && line.includes('|', 1);
    if (row) {
      flush();
      if (!table) {
        if (!/^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1] ?? '')) { para.push(line); continue; }
        out.push(`<table><thead><tr>${cells(line).map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>`);
        table = true;
        i++;
        continue;
      }
      out.push(`<tr>${cells(line).map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`);
      continue;
    }
    endTable();
    if (head) { flush(); out.push(`<h${head[1].length}>${inline(head[2])}</h${head[1].length}>`); continue; }
    if (line.startsWith('- ')) { flush(); out.push(`<ul><li>${inline(line.slice(2))}</li></ul>`); continue; }
    if (!line.trim()) { flush(); continue; }
    para.push(line.trim());
  }
  flush();
  endTable();
  const body = out.join('\n').replace(/<\/ul>\n<ul>/g, '\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="Where every number in the guide comes from, and what the model can and cannot do.">
<style>
  :root { color-scheme: light dark; --ink: #14231f; --soft: #50615c; --paper: #f7f9f8; --line: #d8e0dd; --blue: #1f55f5; }
  @media (prefers-color-scheme: dark) { :root { --ink: #e9f0ed; --soft: #a5b5b0; --paper: #161e1c; --line: #38443f; --blue: #86a5ff; } }
  * { box-sizing: border-box; }
  body { margin: 0 auto; padding: 40px 22px 90px; max-width: 820px; background: var(--paper); color: var(--ink);
         font: 400 17px/1.6 system-ui, -apple-system, 'Segoe UI', sans-serif; }
  h1 { font-size: 32px; line-height: 1.15; margin: 10px 0 6px; }
  h2 { font-size: 23px; margin: 36px 0 8px; }
  h3 { font-size: 18px; margin: 26px 0 6px; }
  p, li { margin: 10px 0; }
  code { font-size: 15px; background: rgb(127 127 127 / .16); padding: 1px 5px; border-radius: 4px; }
  a { color: var(--blue); }
  table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 15px; display: block; overflow-x: auto; }
  th, td { text-align: left; vertical-align: top; padding: 8px 10px; border-bottom: 1px solid var(--line); }
  th { color: var(--soft); font-weight: 600; }
  .back { display: inline-block; margin-bottom: 18px; color: var(--blue); text-decoration: none; font-weight: 600; }
</style>
</head>
<body>
<a class="back" href="${back}">‹ Back to the guide</a>
${body}
</body>
</html>
`;
}

if (process.argv[2]) {
  const [, , from, to, title, back] = process.argv;
  writeFileSync(to, render(readFileSync(from, 'utf8'), { title, back: back ?? './sarcomere.html' }));
}
