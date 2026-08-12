import { assertEquals } from '@std/assert'
import { convert } from '../src/annotations.ts'
import type { Clipping, ClippingKind } from '../src/clippings.ts'
import { Report } from '../src/report.ts'
import { book } from './support.ts'

const BOOK = book('<p>first section text</p>', '<p>second section text</p>')

let ordinal = 0
function clipping(
    text: string,
    over: Partial<Clipping> & { kind?: ClippingKind } = {},
): Clipping {
    return {
        ordinal: ++ordinal,
        clippingTitle: 'Test Book (Nobody)',
        bookTitle: 'Test Book',
        author: 'Nobody',
        kind: 'highlight',
        location: null,
        added: new Date(Date.UTC(2026, 7, 11, 12, 30, 19)),
        text,
        ...over,
    }
}

const options = { color: 'yellow' }

Deno.test('annotations come out in document order, whatever order they went in', () => {
    const report = new Report()
    const file = convert(
        BOOK,
        [clipping('second section'), clipping('first section')],
        options,
        report,
    )
    assertEquals(file.annotations.map((a) => a.text), ['first section', 'second section'])
    assertEquals(report.converted, 2)
    assertEquals(report.dropped, false)
})

Deno.test('bookmarks are reported as skipped, not treated as a failure', () => {
    const report = new Report()
    const file = convert(BOOK, [clipping('', { kind: 'bookmark' })], options, report)
    assertEquals(file.annotations.length, 0)
    assertEquals(report.skips.map((s) => s.reason), ['not a highlight'])
    // Nothing convertible was lost, so this must not change the exit status.
    assertEquals(report.dropped, false)
})

Deno.test('a highlight with an unreadable date is dropped and reported', () => {
    const report = new Report()
    convert(BOOK, [clipping('first section', { added: null })], options, report)
    assertEquals(report.skips.map((s) => s.reason), ['unreadable date'])
    assertEquals(report.dropped, true)
})

Deno.test('a highlight the book does not contain is dropped and reported', () => {
    const report = new Report()
    convert(BOOK, [clipping('nowhere in this book')], options, report)
    assertEquals(report.skips.map((s) => s.reason), ['no match in the book'])
    assertEquals(report.dropped, true)
})

Deno.test('two clippings resolving to one CFI are emitted once', () => {
    // Foliate dedups on the CFI string and drops the later one wholesale, so
    // emitting both would silently lose the second anyway.
    const report = new Report()
    const file = convert(
        BOOK,
        [clipping('first section'), clipping('first  section')],
        options,
        report,
    )
    assertEquals(file.annotations.length, 1)
    assertEquals(report.skips.map((s) => s.reason), ['duplicate of an earlier highlight'])
})

Deno.test('overlapping highlights are both kept', () => {
    const report = new Report()
    const file = convert(
        BOOK,
        [clipping('first section text'), clipping('section')],
        options,
        report,
    )
    assertEquals(file.annotations.length, 2)
    assertEquals(report.dropped, false)
})

Deno.test('timestamps are emitted as ISO-8601 UTC and the shape matches Foliate', () => {
    const report = new Report()
    const [annotation] = convert(BOOK, [clipping('first section')], options, report).annotations
    assertEquals(annotation.created, '2026-08-11T12:30:19.000Z')
    assertEquals(annotation.note, '')
    assertEquals(annotation.modified, '')
    assertEquals(annotation.color, 'yellow')
    assertEquals(Object.keys(annotation), ['value', 'color', 'text', 'note', 'created', 'modified'])
})

Deno.test('the file carries the book metadata Foliate checks on import', () => {
    const report = new Report()
    const file = convert(BOOK, [clipping('first section')], options, report)
    assertEquals(file.metadata.identifier, BOOK.metadata.identifier)
})
