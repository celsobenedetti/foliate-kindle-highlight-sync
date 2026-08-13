import { assertEquals } from '@std/assert'
import { CLIPPINGS_ENV, clippingsPath, wantsStdout } from '../src/main.ts'

function withEnv(value: string | null, fn: () => void) {
    const previous = Deno.env.get(CLIPPINGS_ENV)
    if (value === null) Deno.env.delete(CLIPPINGS_ENV)
    else Deno.env.set(CLIPPINGS_ENV, value)
    try {
        fn()
    } finally {
        if (previous === undefined) Deno.env.delete(CLIPPINGS_ENV)
        else Deno.env.set(CLIPPINGS_ENV, previous)
    }
}

Deno.test(`$${CLIPPINGS_ENV} stands in for --clippings`, () => {
    withEnv('/from/env.txt', () => {
        assertEquals(clippingsPath(undefined), '/from/env.txt')
        // The flag is the more specific instruction, so it wins.
        assertEquals(clippingsPath('/from/flag.txt'), '/from/flag.txt')
    })
})

Deno.test(`without --clippings or $${CLIPPINGS_ENV} there is no file to read`, () => {
    withEnv(null, () => assertEquals(clippingsPath(undefined), undefined))
    // An empty variable is as good as unset, and must not become an empty path.
    withEnv('', () => assertEquals(clippingsPath(undefined), undefined))
})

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
