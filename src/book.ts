// deno-lint-ignore-file no-explicit-any
// Opening a Book. This is the only module that touches vendor/foliate-js/mobi.js,
// so re-vendoring has a blast radius of one file. The vendored code is untyped,
// hence the `any`s at its boundary.
import './dom.ts'
import { MOBI } from '../vendor/foliate-js/mobi.js'
import { normalize, type Normalized } from './text.ts'

/**
 * A linkedom text node. We read its value and hand it straight back to
 * epubcfi.js, so a structural type is all we need — and all linkedom guarantees.
 */
export interface TextNode {
    readonly nodeType: number
    readonly nodeValue: string
}

/** Where a text node's content begins within its Section's `text`. */
export interface Span {
    readonly start: number
    readonly node: TextNode
}

export interface Section {
    /** Position in the Book's section list. A CFI is built from this. */
    readonly index: number
    /** A CFI base the Book declares for itself; MOBI never does, but EPUB would. */
    readonly declaredCfi: string | undefined
    /** Every text node's content, concatenated in document order. */
    readonly text: string
    readonly spans: readonly Span[]
    readonly normalized: Normalized
    /** Raw bytes before this Section, for placing it against a Kindle Location. */
    readonly byteStart: number
    readonly byteSize: number
}

export interface BookMetadata {
    readonly identifier: string
    readonly title: string
    readonly author?: string[]
    readonly [key: string]: unknown
}

export interface Book {
    readonly metadata: BookMetadata
    readonly sections: readonly Section[]
}

function collectTextNodes(root: any): TextNode[] {
    const out: TextNode[] = []
    const walk = (node: any) => {
        for (const child of node.childNodes) {
            if (child.nodeType === 3) out.push(child)
            else if (child.nodeType === 1) walk(child)
        }
    }
    walk(root)
    return out
}

/** Read an AZW3 file and index every Section's text. */
export async function openBook(path: string): Promise<Book> {
    const bytes = await Deno.readFile(path)
    // `unzlib` is only needed for compressed fonts, which we never read.
    const book = await new MOBI({ unzlib: null }).open(new Blob([bytes]))

    const sections: Section[] = []
    let byteStart = 0
    for (const [index, raw] of (book.sections as any[]).entries()) {
        const byteSize: number = raw.size ?? 0
        // Sections marked non-linear carry no document; they still occupy bytes
        // as far as a Kindle Location is concerned.
        if (raw.createDocument) {
            const doc = await raw.createDocument()
            let text = ''
            const spans: Span[] = []
            for (const node of collectTextNodes(doc.documentElement)) {
                spans.push({ start: text.length, node })
                text += node.nodeValue
            }
            sections.push({
                index,
                declaredCfi: raw.cfi,
                text,
                spans,
                normalized: normalize(text),
                byteStart,
                byteSize,
            })
        }
        byteStart += byteSize
    }

    return { metadata: book.metadata as BookMetadata, sections }
}
