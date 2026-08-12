// deno-lint-ignore-file no-explicit-any
// Building CFIs. This is the only module that touches vendor/foliate-js/epubcfi.js.
//
// The CFIs produced here are the identity of an Annotation — Foliate treats two
// Annotations with equal CFI strings as the same one — so this code must be
// deterministic, and it must agree exactly with what Foliate itself would
// generate. test/cfi_golden_test.ts is what establishes that it does.
import * as CFI from '../vendor/foliate-js/epubcfi.js'
import type { Section, TextNode } from './book.ts'

/** Where the CFI for a whole Section starts. */
export function baseCfi(section: Section): string {
    return section.declaredCfi ?? CFI.fake.fromIndex(section.index)
}

interface Point {
    node: TextNode
    offset: number
}

/**
 * Find the text node containing `offset`.
 *
 * `atEnd` picks the node that *ends* at the offset rather than the one that
 * begins there. A boundary sitting exactly between two text nodes belongs to
 * the preceding node; resolve it the other way and the CFI silently addresses
 * the start of the following sibling chunk instead — a plausible-looking string
 * that points at the wrong place.
 */
function locate(section: Section, offset: number, atEnd: boolean): Point {
    const { spans } = section
    let lo = 0, hi = spans.length - 1, found = 0
    while (lo <= hi) {
        const mid = (lo + hi) >> 1
        const start = spans[mid].start
        if (atEnd ? start < offset : start <= offset) {
            found = mid
            lo = mid + 1
        } else hi = mid - 1
    }
    return { node: spans[found].node, offset: offset - spans[found].start }
}

/** The CFI for the half-open range `[start, end)` of a Section's text. */
export function rangeCfi(section: Section, start: number, end: number): string {
    if (!section.spans.length) throw new Error(`section ${section.index} has no text`)
    const from = locate(section, start, false)
    const to = locate(section, end, true)
    // epubcfi.js reads only these five properties off a Range.
    const range = {
        startContainer: from.node,
        startOffset: from.offset,
        endContainer: to.node,
        endOffset: to.offset,
        collapsed: false,
    }
    return CFI.joinIndir(baseCfi(section), CFI.fromRange(range as any))
}

/** Document order, so output is stable across runs. */
export function compareCfi(a: string, b: string): number {
    return CFI.compare(a, b)
}
