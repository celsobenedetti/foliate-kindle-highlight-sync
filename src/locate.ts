// Placing a Highlight in the Book.
//
// Matching is on Normalized Text; the Kindle Location only ranks Candidates
// when the same wording occurs more than once. See
// docs/adr/0002-locate-highlights-by-text-not-location.md — as a filter the
// Location's drift throws away correct matches.
import type { Book, Section } from './book.ts'
import type { Clipping } from './clippings.ts'
import { normalize, occurrences, toSource } from './text.ts'

/** Roughly the span of raw text a single Kindle Location covers. */
export const BYTES_PER_LOCATION = 150

export interface Candidate {
    readonly section: Section
    /** Half-open range in the Section's *source* text, ready for a CFI. */
    readonly start: number
    readonly end: number
    /** Distance into the Book in raw bytes. An estimate, used only for ranking. */
    readonly byteOffset: number
}

export interface Placement {
    readonly clipping: Clipping
    readonly candidates: readonly Candidate[]
    /** The Candidate to emit, or null when the Highlight is unplaceable. */
    readonly chosen: Candidate | null
}

/**
 * Where a Section offset falls in the Book's raw bytes. Section sizes are known
 * in bytes but offsets within a Section are in characters, so this interpolates.
 * Adequate for ranking Candidates; never adequate for placing one.
 */
function estimateByte(section: Section, offset: number): number {
    if (!section.text.length) return section.byteStart
    return section.byteStart + Math.round((offset / section.text.length) * section.byteSize)
}

/** Every place in the Book where this text occurs, in document order. */
export function findCandidates(book: Book, text: string): Candidate[] {
    const needle = normalize(text).text
    if (!needle) return []
    const candidates: Candidate[] = []
    for (const section of book.sections) {
        for (const at of occurrences(section.normalized.text, needle)) {
            const [start, end] = toSource(section.normalized, at, needle.length)
            candidates.push({ section, start, end, byteOffset: estimateByte(section, start) })
        }
    }
    return candidates
}

/** Locate a Highlight, choosing between Candidates by nearest Kindle Location. */
export function place(book: Book, clipping: Clipping): Placement {
    const candidates = findCandidates(book, clipping.text)
    if (candidates.length <= 1) {
        return { clipping, candidates, chosen: candidates[0] ?? null }
    }
    if (clipping.location == null) {
        // Nothing to rank by. Document order at least makes the choice stable.
        return { clipping, candidates, chosen: candidates[0] }
    }
    const target = clipping.location * BYTES_PER_LOCATION
    const chosen = candidates.reduce((best, c) =>
        Math.abs(c.byteOffset - target) < Math.abs(best.byteOffset - target) ? c : best
    )
    return { clipping, candidates, chosen }
}
