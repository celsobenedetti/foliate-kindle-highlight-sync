# Foliate Kindle Highlight Sync

Converts the highlights a Kindle records in `My Clippings.txt` into an annotation file that Foliate
can import for the same book in AZW3 form.

## Language

### Kindle side

**Clippings File**: The append-only log a Kindle writes to `My Clippings.txt`, holding every
highlight, bookmark and note made on that device across all books. _Avoid_: clippings, export,
backup

**Clipping**: A single record in the Clippings File — a Book Title, a Kindle Location, a timestamp,
and (for highlights and notes) a span of text. _Avoid_: entry, record, item

**Highlight**: A Clipping that carries the text the reader selected. The only kind this project
converts.

**Bookmark**: A Clipping that marks a position with no accompanying text. Cannot be converted,
because there is no text to locate and Foliate's importer discards bookmarks.

**Note**: A Clipping carrying a reader's own words rather than the book's, attached to the same
Kindle Location as a Highlight. Recognised but not yet converted.

**Kindle Location**: Kindle's position number, roughly one per 150 bytes of the book's raw text. Too
coarse to identify a passage, precise enough to rank competing Candidates. _Avoid_: position,
offset, loc

**Clipping Title**: The first line of a Clipping, formatted `Title (Author)`. The Author is the last
balanced parenthesised group; everything before it is the Book Title. One book can appear under
several Clipping Titles if the Kindle re-registered it.

### Foliate side

**Book**: An AZW3 file — a KF8-format ebook. The authority on what the text actually says and on the
Identifier that binds annotations to it.

**Identifier**: The unique ID in the Book's MOBI header, which Foliate uses to name the store
holding that book's annotations. Two files of the same work have different Identifiers. _Avoid_:
uid, book id, key

**Section**: One of the documents a Book's text is divided into, in the order Foliate reads them. A
CFI names a passage by its Section's position followed by a path within that Section. _Avoid_:
chapter, spine item, skeleton

**CFI**: The Canonical Fragment Identifier locating a passage — a Section position, then a path
through that Section's element and text-chunk indices, then character offsets. The identity of an
Annotation: Foliate treats two Annotations with equal CFIs as the same one. _Avoid_: epubcfi,
locator, selector

**Annotation**: What this project produces: a CFI, the highlighted text, a colour, and a timestamp.
Foliate's own name for a stored highlight.

**Annotation File**: The JSON document handed to Foliate's "Import Annotations…" dialog, pairing the
Book's metadata with a list of Annotations.

### Matching

**Normalized Text**: Text reduced to a form that survives typesetting — whitespace collapsed and
invisible characters removed — so a Highlight's wording can be compared against a Section's wording.
Matching happens on Normalized Text; offsets are always reported against the original.

**Candidate**: One place in the Book where a Highlight's Normalized Text occurs. A Highlight with no
Candidate is unplaceable; one with several is Ambiguous.

**Ambiguous**: Describes a Highlight with more than one Candidate. Resolved by choosing the
Candidate nearest the Highlight's Kindle Location, and always reported.

**Report**: The account of what could not be converted cleanly — Highlights with no Candidate,
Ambiguous ones and the choice made, and Clippings skipped for their kind or an unreadable date. A
run that reports nothing converted everything.
