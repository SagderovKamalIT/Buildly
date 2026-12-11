type InlinePart = { kind: "text" | "bold" | "code"; text: string };
type ReplyBlock = { kind: "paragraph"; parts: InlinePart[] } | { kind: "code"; text: string; language?: string };

function paragraph(text: string): ReplyBlock {
  const parts: InlinePart[] = [];
  let end = 0;
  for (const match of text.matchAll(/\*\*([^\n*]+)\*\*|`([^`\n]+)`/gu)) {
    if (match.index > end) parts.push({ kind: "text", text: text.slice(end, match.index) });
    parts.push({ kind: match[1] ? "bold" : "code", text: match[1] ?? match[2] });
    end = match.index + match[0].length;
  }
  if (end < text.length) parts.push({ kind: "text", text: text.slice(end) });
  return { kind: "paragraph", parts };
}

export function formatReply(reply: string): ReplyBlock[] {
  const blocks: ReplyBlock[] = [];
  const lines = reply.replace(/\r\n/gu, "\n").split("\n");
  let pending: string[] = [];
  let code: { language?: string; lines: string[] } | undefined;
  for (const line of lines) {
    const fence = /^`{3}([\w+-]*)\s*$/u.exec(line.trimStart());
    if (code) {
      if (fence && !fence[1]) {
        blocks.push({ kind: "code", language: code.language, text: code.lines.join("\n") });
        code = undefined;
      } else {
        code.lines.push(line);
      }
    } else if (fence || !line.trim()) {
      if (pending.length) blocks.push(paragraph(pending.join("\n")));
      pending = [];
      if (fence) code = { language: fence[1] || undefined, lines: [] };
    } else {
      pending.push(line);
    }
  }
  if (code) blocks.push({ kind: "code", language: code.language, text: code.lines.join("\n") });
  if (pending.length) blocks.push(paragraph(pending.join("\n")));
  return blocks;
}
