// The vendored foliate-js expects a browser. These are the only globals it
// reaches for, so installing them is the entire adaptation layer — importing
// this module must happen before anything under vendor/ runs.
import { DOMParser, parseHTML } from 'linkedom'

const g = globalThis as unknown as Record<string, unknown>

// linkedom types this as the DOM's `Window`, which does not describe what it
// actually hands back; the shape we want is just the document.
const { document } = parseHTML(
    '<!doctype html><html><head></head><body></body></html>',
) as unknown as { document: unknown }

g.DOMParser = DOMParser
g.document = document

// linkedom ships no XMLSerializer, but its nodes already stringify to markup.
g.XMLSerializer = class {
    serializeToString(node: unknown) {
        return String(node)
    }
}

g.CSS ??= {
    escape: (s: string) => String(s).replace(/[^a-zA-Z0-9_\u00A0-\uFFFF-]/g, (c) => '\\' + c),
}

g.NodeFilter ??= {
    FILTER_ACCEPT: 1,
    FILTER_REJECT: 2,
    FILTER_SKIP: 3,
    SHOW_ALL: 0xffffffff,
    SHOW_ELEMENT: 1,
    SHOW_TEXT: 4,
}

export { document }
