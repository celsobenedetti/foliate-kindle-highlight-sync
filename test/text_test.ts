import { assertEquals, assertThrows } from '@std/assert'
import { normalize, occurrences, toSource } from '../src/text.ts'

Deno.test('normalize collapses whitespace and trims', () => {
    assertEquals(normalize('  the   quick\n\tbrown  ').text, 'the quick brown')
})

Deno.test('normalize strips the invisible characters typesetters insert', () => {
    // The Standard Ebooks failure: the book reads "beau-ti-ful" with soft
    // hyphens, the clipping reads "beautiful", and nothing matched until this.
    assertEquals(normalize('beau­ti­ful').text, 'beautiful')
    assertEquals(normalize('a​b‌c‍d⁠e﻿f').text, 'abcdef')
})

Deno.test('every normalized character maps back to where it came from', () => {
    const source = '  beau­ti­ful \n day  '
    const n = normalize(source)
    assertEquals(n.text, 'beautiful day')
    assertEquals(n.text.length, n.map.length)
    for (let i = 0; i < n.text.length; i++) {
        const ch = n.text[i]
        // A mapped space stands for a whitespace run; every other character
        // must be the very character found at that source offset.
        if (ch === ' ') assertEquals(/\s/.test(source[n.map[i]]), true)
        else assertEquals(source[n.map[i]], ch)
    }
})

Deno.test('toSource spans the source, not the normalized text', () => {
    const source = 'a  ­bc  d'
    const n = normalize(source)
    assertEquals(n.text, 'a bc d')
    // "bc" sits at normalized 2..4 but source 4..6
    assertEquals(toSource(n, 2, 2), [4, 6])
    assertEquals(source.slice(4, 6), 'bc')
    // the whole thing: from the first character to just past the last
    assertEquals(toSource(n, 0, n.text.length), [0, source.length])
})

Deno.test('toSource rejects ranges it cannot express', () => {
    const n = normalize('abc')
    assertThrows(() => toSource(n, 0, 0), RangeError)
    assertThrows(() => toSource(n, 2, 5), RangeError)
})

Deno.test('occurrences finds overlapping matches', () => {
    assertEquals(occurrences('abababa', 'aba'), [0, 2, 4])
    assertEquals(occurrences('abc', 'z'), [])
    assertEquals(occurrences('abc', ''), [])
})
