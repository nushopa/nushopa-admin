import InitialHtmlPlugin from "./InitialHtmlPlugin";

// 1. accept the prop
export function TextEditorReact({ handleEditorChange, initialHtml = "" }) {
  // ...
  // 2. render the plugin anywhere inside <LexicalComposer>
  <InitialHtmlPlugin html={initialHtml} onClick={handleEditorChange} />;
}
