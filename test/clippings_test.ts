import { assertEquals } from '@std/assert'
import { parseClippings, splitClippingTitle } from '../src/clippings.ts'

Deno.test('the author is the last balanced parenthesised group', () => {
    assertEquals(splitClippingTitle('Sapiens (Yuval Noah Harari)'), {
        bookTitle: 'Sapiens',
        author: 'Yuval Noah Harari',
    })
    // The title's own parentheses must survive.
    assertEquals(splitClippingTitle('Siddhartha (English) (Hermann Hesse)'), {
        bookTitle: 'Siddhartha (English)',
        author: 'Hermann Hesse',
    })
    assertEquals(splitClippingTitle('Behave (Sapolsky, Robert M.)'), {
        bookTitle: 'Behave',
        author: 'Sapolsky, Robert M.',
    })
})

Deno.test('a title without an author group is left whole', () => {
    assertEquals(splitClippingTitle('1984'), { bookTitle: '1984', author: null })
    assertEquals(splitClippingTitle('(Complete Works)'), {
        bookTitle: '(Complete Works)',
        author: null,
    })
})

const FILE = [
    'Siddhartha (English) (Hermann Hesse)',
    '- Your Highlight on Location 233-236 | Added on Tuesday, 11 August 2026 12:30:19',
    '',
    'the word of words',
    '==========',
    'The Picture of Dorian Gray (Oscar Wilde)',
    '- Your Highlight on page 12 | Location 1234-1245 | Added on Friday, 6 February 2026 08:11:31',
    '',
    'beautiful',
    '==========',
    'Sapiens (Yuval Noah Harari)',
    '- Your Bookmark on Location 88 | Added on Monday, 3 March 2025 21:04:00',
    '',
    '',
    '==========',
].join('\n')

Deno.test('parses every meta-line shape the Kindle writes', () => {
    const clippings = parseClippings(FILE)
    assertEquals(clippings.length, 3)

    assertEquals(clippings[0].kind, 'highlight')
    assertEquals(clippings[0].bookTitle, 'Siddhartha (English)')
    assertEquals(clippings[0].location, 233)
    assertEquals(clippings[0].text, 'the word of words')

    // A page number before the Location must not be mistaken for one.
    assertEquals(clippings[1].location, 1234)
    assertEquals(clippings[1].kind, 'highlight')

    assertEquals(clippings[2].kind, 'bookmark')
    assertEquals(clippings[2].text, '')
})

Deno.test('ordinals point at the record in the file', () => {
    assertEquals(parseClippings(FILE).map((c) => c.ordinal), [1, 2, 3])
})

Deno.test('dates are read day-first and kept in device-local time', () => {
    const [first] = parseClippings(FILE)
    const added = first.added!
    assertEquals(added.getFullYear(), 2026)
    assertEquals(added.getMonth(), 7) // August
    assertEquals(added.getDate(), 11)
    assertEquals([added.getHours(), added.getMinutes(), added.getSeconds()], [12, 30, 19])
})

Deno.test('an unreadable date leaves the clipping with none, rather than a guess', () => {
    const foreign = [
        'Siddhartha (Hermann Hesse)',
        '- Sua marcação na Location 233-236 | Adicionado: terça-feira, 11 de agosto de 2026 12:30:19',
        '',
        'the word of words',
        '==========',
    ].join('\n')
    const [clipping] = parseClippings(foreign)
    assertEquals(clipping?.added, null)
    // The kind is unreadable too, so it will be reported rather than converted.
    assertEquals(clipping?.kind, 'unknown')
})

Deno.test('a BOM at the start of the file does not corrupt the first title', () => {
    const [clipping] = parseClippings('﻿' + FILE)
    assertEquals(clipping.bookTitle, 'Siddhartha (English)')
})
