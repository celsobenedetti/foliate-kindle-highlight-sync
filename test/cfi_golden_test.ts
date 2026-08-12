// The golden test: do the CFIs we generate match the ones Foliate itself wrote?
//
// Nothing else can answer that. Everything downstream of CFI generation is a
// heuristic that can only be judged by eye, but this is exact — and it is what
// will catch a linkedom upgrade, or a re-vendoring, that quietly changes how a
// document is indexed.
//
// AZW3 files are large and not ours to commit, so the fixture lives outside the
// repo and the test skips without it:
//
//   K2F_GOLDEN_BOOK=/path/to/book.azw3 \
//   K2F_GOLDEN_ANNOTATIONS=~/.local/share/com.github.johnfactotum.Foliate/<id>.json \
//   deno task test
import { assertEquals, assertGreater } from '@std/assert'
import { openBook } from '../src/book.ts'
import { rangeCfi } from '../src/cfi.ts'
import { findCandidates } from '../src/locate.ts'

const bookPath = Deno.env.get('K2F_GOLDEN_BOOK')
const annotationsPath = Deno.env.get('K2F_GOLDEN_ANNOTATIONS')

Deno.test({
    name: 'reproduces the CFIs Foliate stored for the same book',
    ignore: !bookPath || !annotationsPath,
    async fn() {
        const book = await openBook(bookPath!)
        const stored = JSON.parse(await Deno.readTextFile(annotationsPath!))

        assertEquals(
            book.metadata.identifier,
            stored.metadata.identifier,
            'fixture mismatch: the annotations were written for a different file',
        )
        assertGreater(stored.annotations.length, 0, 'the fixture has no annotations to check')

        const failures: string[] = []
        for (const annotation of stored.annotations) {
            const [candidate] = findCandidates(book, annotation.text)
            if (!candidate) {
                failures.push(`no match for: ${annotation.text.slice(0, 60)}…`)
                continue
            }
            const got = rangeCfi(candidate.section, candidate.start, candidate.end)
            if (got !== annotation.value) {
                failures.push(`expected ${annotation.value}\n       got ${got}`)
            }
        }
        assertEquals(failures, [], `\n${failures.join('\n')}\n`)
    },
})
