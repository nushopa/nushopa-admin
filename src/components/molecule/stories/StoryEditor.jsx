import { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import { tidyMarkdown } from "./markdown";

// Same look as the live story page, without needing the typography plugin.
const previewComponents = {
  h2: (p) => (
    <h2 className="mb-2 mt-6 text-xl font-bold text-mainGreen" {...p} />
  ),
  h3: (p) => (
    <h3 className="mb-1 mt-4 text-lg font-semibold text-mainGreen" {...p} />
  ),
  p: (p) => <p className="my-3 leading-7 text-gray-800" {...p} />,
  ul: (p) => <ul className="my-3 list-disc space-y-1 pl-6" {...p} />,
  ol: (p) => <ol className="my-3 list-decimal space-y-1 pl-6" {...p} />,
  li: (p) => <li className="leading-7 text-gray-800" {...p} />,
  strong: (p) => <strong className="font-semibold text-gray-900" {...p} />,
  em: (p) => <em className="italic" {...p} />,
  a: (p) => <a className="text-mainGreen underline" {...p} />,
  blockquote: (p) => (
    <blockquote
      className="my-4 border-l-4 border-mainGreen pl-4 italic text-gray-700"
      {...p}
    />
  ),
};

const TOOLS = [
  { key: "bold", label: "B", title: "Bold (Ctrl/Cmd+B)", cls: "font-bold" },
  { key: "italic", label: "I", title: "Italic (Ctrl/Cmd+I)", cls: "italic" },
  { key: "h2", label: "H2", title: "Section heading" },
  { key: "h3", label: "H3", title: "Sub-heading" },
  { key: "ul", label: "• List", title: "Bullet list" },
  { key: "ol", label: "1. List", title: "Numbered list" },
  { key: "quote", label: "❝", title: "Quote" },
  { key: "link", label: "Link", title: "Insert link" },
];

export default function StoryEditor({ value, onChange, className = "" }) {
  const ref = useRef(null);
  const [tab, setTab] = useState("write"); // write | preview

  const apply = (key) => {
    const el = ref.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const text = value || "";
    const selected = text.slice(start, end);
    let next = text;
    let cursorStart = start;
    let cursorEnd = end;

    const wrap = (mark, placeholder) => {
      const inner = selected || placeholder;
      next = `${text.slice(0, start)}${mark}${inner}${mark}${text.slice(end)}`;
      cursorStart = start + mark.length;
      cursorEnd = cursorStart + inner.length;
    };

    // Prefix every selected line (or the current line) with `prefix(i)`.
    const prefixLines = (prefix, placeholder) => {
      const lineStart = text.lastIndexOf("\n", start - 1) + 1;
      const lineEndIdx = text.indexOf("\n", end);
      const lineEnd = lineEndIdx === -1 ? text.length : lineEndIdx;
      const block = text.slice(lineStart, lineEnd) || placeholder;
      const changed = block
        .split("\n")
        .map(
          (l, i) =>
            `${prefix(i)}${l.replace(/^(#{1,6}\s|[-*+]\s|\d+[.)]\s|>\s)/, "")}`,
        )
        .join("\n");
      next = `${text.slice(0, lineStart)}${changed}${text.slice(lineEnd)}`;
      cursorStart = lineStart;
      cursorEnd = lineStart + changed.length;
    };

    switch (key) {
      case "bold":
        wrap("**", "bold text");
        break;
      case "italic":
        wrap("*", "italic text");
        break;
      case "h2":
        prefixLines(() => "## ", "Section heading");
        break;
      case "h3":
        prefixLines(() => "### ", "Sub-heading");
        break;
      case "ul":
        prefixLines(() => "- ", "List item");
        break;
      case "ol":
        prefixLines((i) => `${i + 1}. `, "Step");
        break;
      case "quote":
        prefixLines(() => "> ", "Quote");
        break;
      case "link": {
        const url = window.prompt("Link address (https://…)");
        if (!url) return;
        const label = selected || "link text";
        const md = `[${label}](${url})`;
        next = `${text.slice(0, start)}${md}${text.slice(end)}`;
        cursorStart = start + 1;
        cursorEnd = start + 1 + label.length;
        break;
      }
      default:
        return;
    }

    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(cursorStart, cursorEnd);
    });
  };

  const onKeyDown = (e) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const k = e.key.toLowerCase();
    if (k === "b") {
      e.preventDefault();
      apply("bold");
    } else if (k === "i") {
      e.preventDefault();
      apply("italic");
    }
  };

  const tidy = () => {
    const next = tidyMarkdown(value);
    if (next !== value) onChange(next);
  };

  return (
    <div className={`rounded-lg border border-gray-300 bg-white ${className}`}>
      <div className="flex flex-wrap items-center gap-1 border-b bg-gray-50 p-2">
        {TOOLS.map((t) => (
          <button
            key={t.key}
            type="button"
            title={t.title}
            onClick={() => {
              setTab("write");
              // wait for the textarea to mount if we were on Preview
              requestAnimationFrame(() => apply(t.key));
            }}
            className={`rounded border border-gray-200 bg-white px-2.5 py-1 text-sm hover:bg-gray-100 ${t.cls || ""}`}
          >
            {t.label}
          </button>
        ))}
        <button
          type="button"
          onClick={tidy}
          title="Turns plain pasted text into headings, lists and clean spacing"
          className="ml-auto rounded border border-mainGreen px-2.5 py-1 text-sm text-mainGreen hover:bg-green-50"
        >
          ✨ Auto-format
        </button>
        <div className="flex overflow-hidden rounded border border-gray-200 text-sm">
          {["write", "preview"].map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1 capitalize ${tab === id ? "bg-mainGreen text-white" : "bg-white hover:bg-gray-100"}`}
            >
              {id}
            </button>
          ))}
        </div>
      </div>

      {tab === "write" ? (
        <textarea
          ref={ref}
          required
          rows={16}
          value={value}
          onKeyDown={onKeyDown}
          onChange={(e) => onChange(e.target.value)}
          placeholder={
            "Write your story. Use the toolbar for bold, italics, headings and lists.\n\n## Ingredients\n- 800g palm fruits\n- 1kg beef\n\n## How it is prepared\n1. Season the meat…"
          }
          className="block w-full resize-y rounded-b-lg p-3 font-mono text-sm outline-none"
        />
      ) : (
        <div className="min-h-[16rem] p-4">
          {value?.trim() ? (
            <ReactMarkdown
              remarkPlugins={[remarkBreaks]}
              components={previewComponents}
            >
              {value}
            </ReactMarkdown>
          ) : (
            <p className="text-sm text-gray-500">Nothing to preview yet.</p>
          )}
        </div>
      )}
      <p className="border-t px-3 py-2 text-xs text-gray-500">
        Tip: <code>**bold**</code>, <code>*italic*</code>,{" "}
        <code>## Heading</code>, <code>- bullet</code>, <code>1. step</code>.
        Paste plain text and press Auto-format to tidy it up.
      </p>
    </div>
  );
}
