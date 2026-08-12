// The Report: an account of what did not convert cleanly. A run that reports
// nothing converted everything.

export type SkipReason =
    | 'not a highlight'
    | 'no text'
    | 'unreadable date'
    | 'no match in the book'
    | 'duplicate of an earlier highlight'

export interface Skip {
    readonly ordinal: number
    readonly reason: SkipReason
    readonly excerpt: string
}

export interface Ambiguity {
    readonly ordinal: number
    readonly count: number
    readonly section: number
    readonly excerpt: string
}

const EXCERPT = 60

export function excerpt(text: string): string {
    const line = text.replace(/\s+/g, ' ').trim()
    return line.length > EXCERPT ? line.slice(0, EXCERPT) + '…' : line
}

export class Report {
    readonly skips: Skip[] = []
    readonly ambiguities: Ambiguity[] = []
    converted = 0

    skip(ordinal: number, reason: SkipReason, text: string) {
        this.skips.push({ ordinal, reason, excerpt: excerpt(text) })
    }

    ambiguous(ordinal: number, count: number, section: number, text: string) {
        this.ambiguities.push({ ordinal, count, section, excerpt: excerpt(text) })
    }

    /** Whether anything was left out — the difference between exit 0 and exit 1. */
    get dropped(): boolean {
        return this.skips.some((s) => s.reason !== 'not a highlight')
    }

    private byReason(): Map<SkipReason, Skip[]> {
        const groups = new Map<SkipReason, Skip[]>()
        for (const skip of this.skips) {
            const group = groups.get(skip.reason)
            if (group) group.push(skip)
            else groups.set(skip.reason, [skip])
        }
        return groups
    }

    format(): string {
        const lines: string[] = []
        for (const [reason, skips] of this.byReason()) {
            lines.push(`skipped, ${reason} (${skips.length}):`)
            // Bookmarks and notes are expected and uninteresting individually.
            if (reason === 'not a highlight') continue
            for (const s of skips) lines.push(`  clipping ${s.ordinal}: ${s.excerpt}`)
        }
        if (this.ambiguities.length) {
            lines.push(`ambiguous, resolved by Kindle Location (${this.ambiguities.length}):`)
            for (const a of this.ambiguities) {
                lines.push(
                    `  clipping ${a.ordinal}: ${a.count} matches, chose section ${a.section}` +
                        ` — ${a.excerpt}`,
                )
            }
        }
        lines.push(`converted ${this.converted} highlight${this.converted === 1 ? '' : 's'}`)
        return lines.join('\n')
    }
}
