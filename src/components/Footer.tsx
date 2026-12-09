import { QUOTES } from "../lib/quotes";

export function Footer() {
  const zen = QUOTES.some((quote) => quote.sourceName === "ZenQuotes");
  return (
    <footer className="site-footer">
      <p>
        {QUOTES.length} quotations, kept as they were published. Authors are named on each plate.
        When a source did not name one, the author is Unknown.
      </p>
      <p>
        Theme pages were read from{" "}
        <a href="https://en.wikiquote.org/" target="_blank" rel="noreferrer">
          Wikiquote
        </a>
        . Each card links to the page it came from. Wikiquote pages are licensed CC BY-SA; the
        quotations themselves stay attributed to their authors.
        {zen ? (
          <>
            {" "}
            Inspirational quotes provided by{" "}
            <a href="https://zenquotes.io/" target="_blank" rel="noreferrer">
              ZenQuotes API
            </a>
            .
          </>
        ) : null}
      </p>
    </footer>
  );
}
