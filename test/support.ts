// deno-lint-ignore-file no-explicit-any
// Building Sections without an AZW3, so the matching and assembly rules can be
// tested in CI. Only the golden test needs a real book.
import '../src/dom.ts'
import type { Book, Section, Span, TextNode } from '../src/book.ts'
import { normalize } from '../src/text.ts'

/** Index a fragment of markup exactly as book.ts indexes a real Section. */
export function section(html: string, index = 0, byteStart = 0): Section {
    const doc = new (globalThis as any).DOMParser().parseFromString(html, 'text/html')
    const nodes: TextNode[] = []
    const walk = (node: any) => {
        for (const child of node.childNodes) {
            if (child.nodeType === 3) nodes.push(child)
            else if (child.nodeType === 1) walk(child)
        }
    }
    walk(doc.documentElement)

    let text = ''
    const spans: Span[] = []
    for (const node of nodes) {
        spans.push({ start: text.length, node })
        text += node.nodeValue
    }
    return {
        index,
        declaredCfi: undefined,
        text,
        spans,
        normalized: normalize(text),
        byteStart,
        // Close enough for tests: one byte per character.
        byteSize: text.length,
    }
}

/** A Book whose Sections are laid out end to end, as a real one's bytes are. */
export function book(...bodies: string[]): Book {
    const sections: Section[] = []
    let byteStart = 0
    for (const [i, body] of bodies.entries()) {
        // Section indices in a real book are even and start at 1; only their
        // relative order matters here.
        const s = section(`<html><head></head><body>${body}</body></html>`, i, byteStart)
        sections.push(s)
        byteStart += s.byteSize
    }
    return {
        metadata: { identifier: '1', title: 'Test Book' },
        sections,
    }
}
