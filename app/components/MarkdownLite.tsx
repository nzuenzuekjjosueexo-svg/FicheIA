"use client";

/**
 * MarkdownLite — mini-rendu Markdown ultra-léger.
 *
 * Supporte :
 *   - Titres : #, ##, ###
 *   - Listes à puces : "- " ou "* "
 *   - Gras inline : **texte**
 *
 * Volontairement minimaliste : on n'a pas besoin d'un parseur complet
 * pour rendre les fiches générées par Claude (et l'aperçu de la page
 * Rédaction). Si tu veux du Markdown plus riche un jour, remplace par
 * `react-markdown` + `remark-gfm`.
 */

export default function MarkdownLite({ source }: { source: string }) {
  const lines = source.split("\n");
  return (
    <>
      {lines.map((line, i) => {
        if (line.startsWith("### "))
          return (
            <h3
              key={i}
              className="text-lg font-bold mt-5 mb-2 text-app"
            >
              {renderInline(line.slice(4))}
            </h3>
          );
        if (line.startsWith("## "))
          return (
            <h2
              key={i}
              className="text-xl font-bold mt-6 mb-2"
              style={{ color: "var(--c-primary)" }}
            >
              {renderInline(line.slice(3))}
            </h2>
          );
        if (line.startsWith("# "))
          return (
            <h1 key={i} className="text-2xl font-bold mt-6 mb-3 text-app">
              {renderInline(line.slice(2))}
            </h1>
          );
        if (line.startsWith("- ") || line.startsWith("* "))
          return (
            <li key={i} className="ml-6 list-disc mb-1">
              {renderInline(line.slice(2))}
            </li>
          );
        if (line.trim() === "") return <div key={i} className="h-2" />;
        return (
          <p key={i} className="mb-2">
            {renderInline(line)}
          </p>
        );
      })}
    </>
  );
}

function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) =>
    p.startsWith("**") && p.endsWith("**") ? (
      <strong key={i} className="font-semibold text-app">
        {p.slice(2, -2)}
      </strong>
    ) : (
      <span key={i}>{p}</span>
    )
  );
}
