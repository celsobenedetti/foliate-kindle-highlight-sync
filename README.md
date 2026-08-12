# Foliate Kindle Highlight Sync

This Deno program reads the highlights from a `My Clippings.txt` kindle file,
and create corresponding JSON annotation file for folliate.

Usage:

- `k2f --clippings "My Clippings.txt" --book "some-book.azw3"`

1. we read the azw3 file to identify book name
2. we read the My Clippings.txt file to identify the highlights corresponding to
   the book
   1. if not found, exit early
3. read azw3 for any information needed.
4. write the corresponding annotation.json file

## references

- https://docs.fileformat.com/ebook/azw3/
- `~/local/foliate` local clone of foliate
- `/home/celso/projects/foliate-kindle-highlight-sync/My Clippings.txt` example
  clippings file
- `/home/celso/projects/foliate-kindle-highlight-sync/Annotations for “Siddhartha (English)”.json`
  example folliate annotation file
- `/mnt/1tb/sync/docs/books/2026/may/2026_05_siddhartha_(english)__hermann_hesse__2019__amaryllis__isbn13_9789388241502__813d3a5cd970b3ba333ddf3155d38af5__anna’s_archive.azw3`
  example book
- [foliate mantainer comment about the technical limitations](https://github.com/johnfactotum/foliate/issues/259#issuecomment-609331318)
- [W3C EPUB Canonical Fragment Identifiers 1.1](https://w3c.github.io/epub-specs/epub33/epubcfi/)
