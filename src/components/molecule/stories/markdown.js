export function tidyMarkdown(input = "") {
  const lines = String(input).replace(/\r\n?/g, "\n").split("\n");
  const out = [];

  const isBlank = (l) => !l || !l.trim();
  const isStructured = (l) => /^\s*(#{1,6}\s|[-*+]\s|\d+[.)]\s|>\s)/.test(l);

  for (let i = 0; i < lines.length; i += 1) {
    let line = lines[i].replace(/\s+$/, "");
    const prevBlank = i === 0 || isBlank(lines[i - 1]);
    const next = lines[i + 1];

    // bullets
    line = line.replace(/^\s*[•–—·]\s+/, "- ").replace(/^\s*\*\s+/, "- ");
    // numbered steps: "1.  text" / "1) text" -> "1. text"
    line = line.replace(/^\s*(\d+)[.)]\s+/, "$1. ");

    const looksLikeHeading =
      prevBlank &&
      !isStructured(line) &&
      line.trim().length > 0 &&
      line.trim().length <= 60 &&
      !/[.!?,;:"”’)]$/.test(line.trim()) &&
      next !== undefined &&
      !isBlank(next);

    if (looksLikeHeading) line = `## ${line.trim()}`;

    if (isBlank(line)) {
      if (out.length && !isBlank(out[out.length - 1])) out.push("");
    } else {
      out.push(line);
    }
  }
  while (out.length && isBlank(out[out.length - 1])) out.pop();
  return out.join("\n");
}
