// Assembling the Annotation File that Foliate's "Import Annotations…" dialog reads.
import type { Book, BookMetadata } from './book.ts'
import type { Clipping } from './clippings.ts'
import { compareCfi, rangeCfi } from './cfi.ts'
import { place } from './locate.ts'
import type { Report } from './report.ts'

export interface Annotation {
    /** The CFI. Foliate treats this as the Annotation's identity. */
    readonly value: string
    readonly color: string
    readonly text: string
    readonly note: string
    /** ISO-8601 UTC. */
    readonly created: string
    readonly modified: string
}

export interface AnnotationFile {
    readonly metadata: BookMetadata
    readonly annotations: readonly Annotation[]
}

export interface ConvertOptions {
    readonly color: string
}

/**
 * Convert this Book's Clippings into Annotations, recording everything that
 * could not be converted in `report`.
 */
export function convert(
    book: Book,
    clippings: readonly Clipping[],
    options: ConvertOptions,
    report: Report,
): AnnotationFile {
    const annotations: Annotation[] = []
    // Foliate drops an incoming Annotation whose CFI it already holds, so two
    // Clippings resolving to the same CFI must not both be emitted.
    const seen = new Set<string>()

    for (const clipping of clippings) {
        if (clipping.kind !== 'highlight') {
            report.skip(clipping.ordinal, 'not a highlight', `${clipping.kind}`)
            continue
        }
        if (!clipping.text.trim()) {
            report.skip(clipping.ordinal, 'no text', clipping.clippingTitle)
            continue
        }
        if (!clipping.added) {
            report.skip(clipping.ordinal, 'unreadable date', clipping.text)
            continue
        }

        const { candidates, chosen } = place(book, clipping)
        if (!chosen) {
            report.skip(clipping.ordinal, 'no match in the book', clipping.text)
            continue
        }
        if (candidates.length > 1) {
            report.ambiguous(
                clipping.ordinal,
                candidates.length,
                chosen.section.index,
                clipping.text,
            )
        }

        const value = rangeCfi(chosen.section, chosen.start, chosen.end)
        if (seen.has(value)) {
            report.skip(clipping.ordinal, 'duplicate of an earlier highlight', clipping.text)
            continue
        }
        seen.add(value)

        annotations.push({
            value,
            color: options.color,
            // The Book's own wording for the range, which is what Foliate stores.
            text: chosen.section.text.slice(chosen.start, chosen.end),
            note: '',
            created: clipping.added.toISOString(),
            modified: '',
        })
        report.converted++
    }

    // Document order, so re-running produces a byte-identical file.
    annotations.sort((a, b) => compareCfi(a.value, b.value))
    return { metadata: book.metadata, annotations }
}
