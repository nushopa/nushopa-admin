import { useEffect, useRef } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $generateNodesFromDOM } from "@lexical/html";
import { $getRoot } from "lexical";

// Loads saved HTML into the editor once, so editing starts from the
// existing description instead of an empty editor.
export default function InitialHtmlPlugin({ html }) {
  const [editor] = useLexicalComposerContext();
  const loadedFor = useRef(null);

  useEffect(() => {
    if (!html || loadedFor.current === html) return;
    loadedFor.current = html;

    editor.update(() => {
      const dom = new DOMParser().parseFromString(html, "text/html");
      const root = $getRoot();
      root.clear();
      root.append(...$generateNodesFromDOM(editor, dom));
    });
  }, [editor, html]);

  return null;
}
