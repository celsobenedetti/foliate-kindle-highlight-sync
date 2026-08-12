import { assertEquals } from '@std/assert'
import { rangeCfi } from '../src/cfi.ts'
import { section } from './support.ts'

// An empty <head> so <body> is the second element child, as in a real book.
const HTML = '<html><head></head><body><p>Hello <b>brave</b> world</p></body></html>'

Deno.test('a range ending between two text nodes ends in the preceding one', () => {
    const s = section(HTML)
    assertEquals(s.text, 'Hello brave world')

    // "Hello brave" ends at offset 11, exactly where " world" begins. That
    // boundary belongs to <b>'s text node. Resolve it forwards instead and the
    // CFI ends at /3:0 — a valid-looking string pointing at the wrong place,
    // which is how this went unnoticed the first time.
    assertEquals(rangeCfi(s, 0, 11), 'epubcfi(/6/2!/4/2,/1:0,/2/1:5)')
})

Deno.test('a range inside a single text node stays there', () => {
    const s = section(HTML)
    assertEquals(rangeCfi(s, 0, 5), 'epubcfi(/6/2!/4/2,/1:0,/1:5)')
    assertEquals(rangeCfi(s, 6, 11), 'epubcfi(/6/2!/4/2/2,/1:0,/1:5)')
})

Deno.test('a range genuinely ending in a later node is not pulled back', () => {
    const s = section(HTML)
    // "brave world" ends inside " world", so the end stays in /3.
    assertEquals(rangeCfi(s, 6, 17), 'epubcfi(/6/2!/4/2,/2/1:0,/3:6)')
})
