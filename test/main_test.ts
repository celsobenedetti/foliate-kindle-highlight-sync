import { assertEquals } from '@std/assert'
import { wantsStdout } from '../src/main.ts'

Deno.test('--out - is recognised despite parseArgs treating a bare dash as positional', () => {
    assertEquals(wantsStdout(['--book', 'b.azw3', '--out', '-']), true)
    assertEquals(wantsStdout(['--out=-']), true)
})

Deno.test('a real path, or no --out at all, does not divert to stdout', () => {
    assertEquals(wantsStdout(['--out', 'annotations.json']), false)
    assertEquals(wantsStdout(['--book', 'b.azw3']), false)
    // A dash that belongs to another option is not ours.
    assertEquals(wantsStdout(['--color', '-']), false)
})
