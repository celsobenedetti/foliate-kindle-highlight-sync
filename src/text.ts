// Normalized Text: the form in which a Highlight's wording can be compared
// against a Book's wording. Offsets in this form are meaningless to a CFI, so
// every Normalized carries the map back to where it came from.

/**
 * Characters a typesetter inserts and a Kindle Clipping never carries: soft
 * hyphen above all, plus the zero-width family. A hyphenated edition is
 * unmatchable without stripping these.
 */
const INVISIBLE = /[\u00AD\u200B\u200C\u200D\u2060\uFEFF]/

const WHITESPACE = /\s/

export interface Normalized {
    /** Whitespace collapsed to single spaces, invisible characters dropped, ends trimmed. */
    readonly text: string
    /** `map[i]` is the offset into the source of normalized character `i`. */
    readonly map: readonly number[]
}

/** Reduce text to its comparable form, remembering where each character came from. */
export function normalize(source: string): Normalized {
    const out: string[] = []
    const map: number[] = []
    // Where the current run of whitespace began, or -1 if we are not in one.
    // A run is emitted as a single space only once a non-space follows it, so
    // leading and trailing whitespace is dropped by construction.
    let run = -1
    for (let i = 0; i < source.length; i++) {
        const ch = source[i]
        if (INVISIBLE.test(ch)) continue
        if (WHITESPACE.test(ch)) {
            if (out.length && run < 0) run = i
            continue
        }
        if (run >= 0) {
            out.push(' ')
            map.push(run)
            run = -1
        }
        out.push(ch)
        map.push(i)
    }
    return { text: out.join(''), map }
}

/**
 * Translate a match in normalized coordinates into the half-open range it
 * occupies in the source. Nothing downstream of this may see a normalized
 * offset: a CFI addresses the document as it actually is.
 */
export function toSource(n: Normalized, start: number, length: number): [number, number] {
    if (length <= 0) throw new RangeError('an empty match has no source range')
    const end = start + length - 1
    if (start < 0 || end >= n.map.length) throw new RangeError('match falls outside the text')
    return [n.map[start], n.map[end] + 1]
}

/** Every offset in `haystack` at which `needle` occurs, including overlaps. */
export function occurrences(haystack: string, needle: string): number[] {
    if (!needle) return []
    const out: number[] = []
    for (let at = haystack.indexOf(needle); at !== -1; at = haystack.indexOf(needle, at + 1)) {
        out.push(at)
    }
    return out
}
