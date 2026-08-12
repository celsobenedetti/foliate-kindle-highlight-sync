// Reading the Clippings File: the append-only log a Kindle writes for every
// book on the device. Records are separated by a line of ten equals signs and
// have a fixed four-line shape:
//
//     Siddhartha (English) (Hermann Hesse)
//     - Your Highlight on Location 1234-1245 | Added on Friday, 6 February 2026 08:11:31
//     <blank>
//     the highlighted text
//
// A Bookmark has the same shape with no text. Some records carry a page number
// before the Location; a few carry no Location at all.

export type ClippingKind = 'highlight' | 'bookmark' | 'note' | 'unknown'

export interface Clipping {
    /** Position in the Clippings File, 1-based, so the Report can point at it. */
    readonly ordinal: number
    /** The record's first line, verbatim — what `--title` is matched against. */
    readonly clippingTitle: string
    readonly bookTitle: string
    readonly author: string | null
    readonly kind: ClippingKind
    /** The Kindle Location the passage starts at, if the record states one. */
    readonly location: number | null
    /** Parsed as device-local time; null when the line could not be read. */
    readonly added: Date | null
    readonly text: string
}

const SEPARATOR = '=========='

const MONTHS = [
    'january',
    'february',
    'march',
    'april',
    'may',
    'june',
    'july',
    'august',
    'september',
    'october',
    'november',
    'december',
]

const KIND = /Your\s+(\w+)/i
const LOCATION = /\bLocation\s+(\d+)/i
// English, day first. A Kindle localised to another language writes month names
// we cannot read; those records are skipped and reported rather than guessed at.
const ADDED =
    /^Added on\s+\w+,?\s+(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})\s*([AaPp][Mm])?$/

function parseKind(part: string): ClippingKind {
    const word = KIND.exec(part)?.[1]?.toLowerCase()
    if (word === 'highlight') return 'highlight'
    if (word === 'bookmark') return 'bookmark'
    if (word === 'note') return 'note'
    return 'unknown'
}

function parseAdded(part: string): Date | null {
    const m = ADDED.exec(part)
    if (!m) return null
    const [, day, monthName, year, hour, minute, second, meridiem] = m
    const month = MONTHS.indexOf(monthName.toLowerCase())
    if (month < 0) return null
    let h = Number(hour)
    if (meridiem) {
        const pm = meridiem.toLowerCase() === 'pm'
        h = h % 12 + (pm ? 12 : 0)
    }
    const date = new Date(Number(year), month, Number(day), h, Number(minute), Number(second))
    // Reject a rolled-over date such as 31 February, which Date silently accepts.
    return date.getMonth() === month && date.getDate() === Number(day) ? date : null
}

/**
 * Split `Title (Author)`. The Author is the *last balanced* parenthesised
 * group, so a title that contains parentheses of its own — `Siddhartha
 * (English) (Hermann Hesse)` — survives intact.
 */
export function splitClippingTitle(line: string): { bookTitle: string; author: string | null } {
    const s = line.trim()
    if (!s.endsWith(')')) return { bookTitle: s, author: null }
    let depth = 0
    for (let i = s.length - 1; i >= 0; i--) {
        if (s[i] === ')') depth++
        else if (s[i] === '(') {
            if (--depth > 0) continue
            const bookTitle = s.slice(0, i).trim()
            // A line that is nothing but a parenthesised group is a title, not an author.
            if (!bookTitle) break
            return { bookTitle, author: s.slice(i + 1, -1).trim() || null }
        }
    }
    return { bookTitle: s, author: null }
}

/** Read every record in a Clippings File. Malformed records are dropped silently. */
export function parseClippings(source: string): Clipping[] {
    const clippings: Clipping[] = []
    const records = source.replace(/^﻿/, '').split(SEPARATOR)
    for (const [i, record] of records.entries()) {
        const lines = record.split('\n').map((l) => l.replace(/\r$/, ''))
        while (lines.length && !lines[0].trim()) lines.shift()
        if (lines.length < 2) continue

        // A meta line we cannot read yields kind 'unknown' rather than dropping
        // the record: a Kindle localised to another language should show up in
        // the Report, not vanish.
        const [clippingTitle, meta] = lines
        const parts = meta.split('|').map((p) => p.trim())

        const location = parts.map((p) => LOCATION.exec(p)?.[1]).find((v) => v != null)
        const added = parts.map(parseAdded).find((d) => d != null) ?? null

        clippings.push({
            ordinal: i + 1,
            clippingTitle: clippingTitle.trim(),
            ...splitClippingTitle(clippingTitle),
            kind: parseKind(parts[0]),
            location: location != null ? Number(location) : null,
            added,
            text: lines.slice(2).join('\n').trim(),
        })
    }
    return clippings
}
