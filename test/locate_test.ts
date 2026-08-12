import { assertEquals } from '@std/assert'
import type { Clipping } from '../src/clippings.ts'
import { BYTES_PER_LOCATION, findCandidates, place } from '../src/locate.ts'
import { book } from './support.ts'

function highlight(text: string, location: number | null): Clipping {
    return {
        ordinal: 1,
        clippingTitle: 'Test Book (Nobody)',
        bookTitle: 'Test Book',
        author: 'Nobody',
        kind: 'highlight',
        location,
        added: new Date(2026, 7, 11, 12, 0, 0),
        text,
    }
}

// A Location covers ~150 bytes, so sections have to be realistically long for
// one to distinguish them at all.
const FILLER = `<p>${'padding text '.repeat(120)}</p>`

// "the same word" appears in every section; the second section also repeats it.
const BOOK = book(
    `<p>opening lines with the same word inside</p>${FILLER}`,
    `<p>middle part with the same word here and the same word again</p>${FILLER}`,
    `<p>closing part with the same word at the end</p>${FILLER}`,
)

/** The Location a Kindle would report for the phrase in this section. */
function locationOf(index: number): number {
    const section = BOOK.sections[index]
    return Math.round(
        (section.byteStart + section.text.indexOf('the same word')) /
            BYTES_PER_LOCATION,
    )
}

Deno.test('a highlight matched by wording alone needs no Location', () => {
    const { candidates, chosen } = place(BOOK, highlight('opening lines', null))
    assertEquals(candidates.length, 1)
    assertEquals(chosen?.section.index, 0)
})

Deno.test('text that differs only in whitespace still matches', () => {
    const { chosen } = place(BOOK, highlight('opening\n  lines   with', 0))
    assertEquals(chosen?.section.index, 0)
    assertEquals(BOOK.sections[0].text.slice(chosen!.start, chosen!.end), 'opening lines with')
})

Deno.test('the Location picks between candidates, and it is the nearest that wins', () => {
    for (const index of [0, 1, 2]) {
        const { candidates, chosen } = place(BOOK, highlight('the same word', locationOf(index)))
        assertEquals(candidates.length, 4, 'the fixture should be genuinely ambiguous')
        assertEquals(chosen?.section.index, index)
    }
})

Deno.test('an ambiguous highlight with no Location resolves in document order', () => {
    const { chosen } = place(BOOK, highlight('the same word', null))
    assertEquals(chosen?.section.index, 0)
})

Deno.test('a highlight from another edition has no candidate at all', () => {
    const { candidates, chosen } = place(BOOK, highlight('a sentence this book never contains', 1))
    assertEquals(candidates, [])
    assertEquals(chosen, null)
})

Deno.test('candidates come back in document order', () => {
    const found = findCandidates(BOOK, 'the same word')
    assertEquals(found.map((c) => c.section.index), [0, 1, 1, 2])
    assertEquals(found[1].start < found[2].start, true)
})
