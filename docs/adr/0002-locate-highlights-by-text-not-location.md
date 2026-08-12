# Locate highlights by matching text, using Kindle Locations only to rank

Every Clipping carries a Kindle Location, which looks like the obvious way to place a Highlight in
the Book. It is not: a Location covers roughly 150 bytes of raw text, so it names a neighbourhood
rather than a passage, and Foliate's maintainer reached the same conclusion when the feature was
first requested — text matching is the only workable approach, and it is "a bit unreliable". We
match on Normalized Text, and use the Location to choose between Candidates when the same text
occurs more than once.

## Considered options

- **Locate by Kindle Location alone.** No text comparison, immune to edition differences. But a
  Location cannot resolve to a character offset, which is what a CFI needs.
- **Filter Candidates by Location, then match text.** Measured against real clippings,
  `location × 150` predicted the correct Section 10/10 for one book but only 10/14 for another,
  always landing one Section early. As a filter that drift discards correct matches.
- **Match text, rank Candidates by Location (chosen).** Ranking tolerates the drift: the true
  Candidate was nearest the stated Location in every observed case, including a Highlight of the
  single word "soul" that occurs 31 times.

## Consequences

Matching is against the Book on disk, so a Highlight taken from a different edition simply has no
Candidate. This is not a defect to be tuned away — it is the tool discovering that the two files are
different books, and it belongs in the Report.

Normalization is what makes matching work at all — collapsing whitespace and stripping invisible
characters, soft hyphens above all, which every hyphenated Standard Ebooks release is full of and
which no Kindle Clipping ever contains. Because normalization moves offsets, matching must map
positions back to the original text before building a CFI, and can never emit offsets measured in
normalized coordinates.
