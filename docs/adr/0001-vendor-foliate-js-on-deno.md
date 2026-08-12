# Vendor foliate-js and run on Deno, rather than reimplement KF8 in Go

The project began as a Go program. Producing a CFI Foliate accepts requires decompressing a KF8 book
(HUFF/CDIC), rebuilding each Section's document from the skeleton and fragment tables, and then
indexing that document's nodes by exactly the rules Foliate applies — a reimplementation of
`mobi.js` and `epubcfi.js` in Go, with no way to know it agreed with Foliate short of building a
test oracle out of the very code we were avoiding. We vendor those two files from foliate-js instead
and run them on Deno, so the CFIs are produced by the same code that reads them.

## Considered options

- **Reimplement KF8 and CFI generation in Go.** A self-contained static binary, and the language the
  repo started in. Roughly 1.5–2.5k lines, and every divergence from foliate-js — in decompression,
  document reconstruction, or node indexing — misplaces highlights silently.
- **Reimplement in Go, with a Node harness as a test oracle.** Removes the correctness risk but
  keeps the cost, and makes the JavaScript a build-time dependency anyway.
- **Vendor foliate-js (chosen).** `mobi.js` and `epubcfi.js` have no imports between them and no
  dependency tree; their entire external surface is `DOMParser`, `XMLSerializer`, `NodeFilter`,
  `CSS.escape`, and one `document` reference. The only runtime dependency is a DOM implementation.

Deno over Node or Bun because the DOM implementation — not the runtime — is the real dependency, and
Deno alone declares it inline with a single lockfile, no `package.json` and no `node_modules` to
either vendor or gitignore. That keeps the vendored foliate-js and everything it needs versioned in
git.

## Consequences

Correctness now rests on `linkedom` parsing a document the way WebKitGTK does, since Foliate runs in
a WebKitGTK webview. A spike against a HUFF/CDIC-compressed book reproduced all five CFIs Foliate
had already written for it, character offsets included, so the assumption holds today — but it is an
assumption, and a `linkedom` upgrade could break it without breaking anything that looks related.
The golden-CFI test exists to catch that.

Vendored files are a fork the moment they are copied. foliate-js is not versioned or published;
record the upstream commit alongside the files, and expect to re-vendor by hand when Foliate changes
how it builds documents.
