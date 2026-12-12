"use client";

import { useEffect, useId, useRef } from "react";

type Tool = { label: string; text: string; command: string; arg?: string; className?: string };

const TOOLS: Tool[] = [
  { label: "Bold", text: "B", command: "bold", className: "font-bold" },
  { label: "Italic", text: "I", command: "italic", className: "italic" },
  { label: "Heading", text: "H", command: "formatBlock", arg: "<h3>" },
  { label: "Normal text", text: "¶", command: "formatBlock", arg: "<p>" },
  { label: "Bulleted list", text: "• List", command: "insertUnorderedList" },
  { label: "Numbered list", text: "1. List", command: "insertOrderedList" },
  { label: "Add link", text: "Link", command: "link" },
  { label: "Remove formatting", text: "Clear", command: "removeFormat" },
];

/**
 * Small formatted-text editor (bold, italic, headings, lists, links).
 * The HTML it produces is cleaned again on the server before saving
 * (sanitizeRichText), so pasted styles or scripts never reach the website.
 * Pasting always inserts plain text, to avoid hidden formatting from Word.
 */
export function RichTextEditor({
  label,
  value,
  onChange,
  hint,
  error,
}: {
  label: string;
  value: string;
  onChange: (html: string) => void;
  hint?: string;
  error?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const labelId = useId();
  const hintId = useId();

  // Put the starting HTML in once; afterwards the browser owns the content (keeps the cursor in place).
  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) ref.current.innerHTML = value;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const emit = () => onChange(ref.current?.innerHTML === "<br>" ? "" : (ref.current?.innerHTML ?? ""));

  const run = (command: string, arg?: string) => {
    ref.current?.focus();
    // execCommand is old but still the simplest way to format editable text in every browser.
    document.execCommand(command, false, arg);
    emit();
  };

  const addLink = () => {
    const url = window.prompt("Link address (e.g. /contact or https://…)");
    if (!url) return;
    const safe = /^(https?:\/\/|mailto:|tel:|\/)/.test(url.trim()) ? url.trim() : `https://${url.trim()}`;
    run("createLink", safe);
  };

  const apply = (tool: Tool) => (tool.command === "link" ? addLink() : run(tool.command, tool.arg));

  return (
    <div>
      <p id={labelId} className="text-sm font-bold text-foreground">
        {label}
      </p>
      {hint && (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      )}
      <div
        className={`mt-1 overflow-hidden rounded-[var(--radius-control)] border bg-background focus-within:border-primary ${
          error ? "border-red-600" : "border-line"
        }`}
      >
        <div role="toolbar" aria-label={`${label} formatting`} className="flex flex-wrap gap-1 border-b border-line bg-surface p-1.5">
          {TOOLS.map((t) => (
            <button
              key={t.label}
              type="button"
              title={t.label}
              aria-label={t.label}
              onMouseDown={(e) => e.preventDefault()} // keep the text selection
              onClick={() => apply(t)}
              className={`min-w-8 rounded px-2 py-1 text-xs text-foreground hover:bg-background ${t.className ?? ""}`}
            >
              {t.text}
            </button>
          ))}
        </div>
        <div
          ref={ref}
          role="textbox"
          aria-multiline="true"
          aria-labelledby={labelId}
          aria-describedby={hint ? hintId : undefined}
          aria-invalid={error ? true : undefined}
          contentEditable
          suppressContentEditableWarning
          onInput={emit}
          onBlur={emit}
          onPaste={(e) => {
            e.preventDefault();
            document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
            emit();
          }}
          className="rich-text min-h-40 px-3 py-2 text-sm outline-none"
        />
      </div>
      {error && <p className="mt-1 text-xs font-bold text-red-700">{error}</p>}
    </div>
  );
}
