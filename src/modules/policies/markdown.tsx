/**
 * Minimal, dependency-free markdown renderer for policy documents.
 *
 * Scope is deliberately narrow: headings, paragraphs, tables, blockquotes,
 * ordered and unordered lists, horizontal rules, and inline bold / code / links.
 * That is exactly what the compliance documents use, and keeping it in-house
 * avoids a rendering dependency whose output could drift.
 *
 * Output is React elements, never raw HTML, so document content cannot inject
 * markup into the page.
 */
import type { ReactNode } from "react";

type Block =
  | { kind: "h"; level: 1 | 2 | 3; text: string }
  | { kind: "p"; text: string }
  | { kind: "quote"; lines: string[] }
  | { kind: "ul"; items: string[] }
  | { kind: "ol"; items: string[] }
  | { kind: "hr" }
  | { kind: "table"; head: string[]; rows: string[][] };

/** Inline formatting: **bold**, `code`, [text](href). */
function inline(text: string, keyPrefix: string): ReactNode[] {
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  const parts = text.split(pattern).filter((p) => p !== "");
  return parts.map((part, i) => {
    const key = `${keyPrefix}-${i}`;
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={key} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={key} className="rounded bg-paper-2 px-1 py-0.5 font-mono text-[0.9em]">
          {part.slice(1, -1)}
        </code>
      );
    }
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (link) {
      return (
        <a key={key} href={link[2]} className="font-medium text-ink underline underline-offset-4">
          {link[1]}
        </a>
      );
    }
    return <span key={key}>{part}</span>;
  });
}

function parse(source: string): Block[] {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;

  const isTableRow = (l: string) => l.trim().startsWith("|") && l.trim().endsWith("|");
  const cells = (l: string) => l.trim().slice(1, -1).split("|").map((c) => c.trim());

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed === "") { i++; continue; }

    if (trimmed === "---") { blocks.push({ kind: "hr" }); i++; continue; }

    const heading = /^(#{1,3})\s+(.*)$/.exec(trimmed);
    if (heading) {
      blocks.push({ kind: "h", level: heading[1].length as 1 | 2 | 3, text: heading[2] });
      i++;
      continue;
    }

    // Table: header row, separator row, body rows.
    if (isTableRow(trimmed) && i + 1 < lines.length && /^\|[\s:-]+\|/.test(lines[i + 1].trim())) {
      const head = cells(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && isTableRow(lines[i])) {
        rows.push(cells(lines[i]));
        i++;
      }
      blocks.push({ kind: "table", head, rows });
      continue;
    }

    if (trimmed.startsWith(">")) {
      const quote: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quote.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      blocks.push({ kind: "quote", lines: quote });
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
        i++;
      }
      blocks.push({ kind: "ul", items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push({ kind: "ol", items });
      continue;
    }

    // Paragraph: consume until a blank line or a new block starts.
    const para: string[] = [];
    while (i < lines.length) {
      const t = lines[i].trim();
      if (t === "" || t.startsWith("#") || t.startsWith(">") || t === "---") break;
      if (isTableRow(t) || /^[-*]\s+/.test(t) || /^\d+\.\s+/.test(t)) break;
      para.push(t);
      i++;
    }
    if (para.length) blocks.push({ kind: "p", text: para.join(" ") });
  }

  return blocks;
}

export function PolicyDocument({ source }: { source: string }) {
  const blocks = parse(source);

  return (
    <div className="policy-prose">
      {blocks.map((block, index) => {
        const key = `b${index}`;
        switch (block.kind) {
          case "h": {
            const text = inline(block.text, key);
            if (block.level === 1) return <h1 key={key} className="mt-10 text-[clamp(1.8rem,3vw,2.5rem)] font-semibold leading-tight first:mt-0">{text}</h1>;
            if (block.level === 2) return <h2 key={key} className="mt-10 border-t border-rule pt-6 text-[1.35rem] font-semibold leading-snug">{text}</h2>;
            return <h3 key={key} className="mt-7 text-[1.1rem] font-semibold">{text}</h3>;
          }
          case "p":
            return <p key={key} className="mt-4 text-[15.5px] leading-relaxed text-ink-2">{inline(block.text, key)}</p>;
          case "quote":
            return (
              <blockquote key={key} className="mt-5 rounded-ctl border-l-2 border-accent bg-paper-2 px-5 py-4 text-[15px] leading-relaxed text-ink-2">
                {block.lines.map((l, j) => (
                  <p key={`${key}-${j}`} className={j ? "mt-2" : ""}>{inline(l, `${key}-${j}`)}</p>
                ))}
              </blockquote>
            );
          case "ul":
            return (
              <ul key={key} className="mt-4 list-disc space-y-2 pl-5 text-[15.5px] leading-relaxed text-ink-2">
                {block.items.map((item, j) => <li key={`${key}-${j}`}>{inline(item, `${key}-${j}`)}</li>)}
              </ul>
            );
          case "ol":
            return (
              <ol key={key} className="mt-4 list-decimal space-y-2 pl-5 text-[15.5px] leading-relaxed text-ink-2">
                {block.items.map((item, j) => <li key={`${key}-${j}`}>{inline(item, `${key}-${j}`)}</li>)}
              </ol>
            );
          case "hr":
            return <hr key={key} className="mt-8 border-rule" />;
          case "table":
            return (
              <div key={key} className="thin-scroll mt-5 overflow-x-auto">
                <table className="w-full min-w-[520px] border-collapse text-left text-[14.5px]">
                  <thead>
                    <tr className="border-b border-ink/20">
                      {block.head.map((h, j) => (
                        <th key={`${key}-h-${j}`} className="px-3 py-2.5 align-top font-semibold text-ink">
                          {inline(h, `${key}-h-${j}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, r) => (
                      <tr key={`${key}-r-${r}`} className="border-b border-rule/70 align-top last:border-0">
                        {row.map((cell, c) => (
                          <td key={`${key}-r-${r}-c-${c}`} className="px-3 py-2.5 text-ink-2">
                            {inline(cell, `${key}-r-${r}-c-${c}`)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          default:
            return null;
        }
      })}
    </div>
  );
}
