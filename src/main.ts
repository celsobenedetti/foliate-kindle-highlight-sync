// k2f — turn Kindle highlights into a Foliate annotation file.
import { parseArgs } from '@std/cli/parse-args'
import { openBook } from './book.ts'
import { type Clipping, parseClippings } from './clippings.ts'
import { convert } from './annotations.ts'
import { Report } from './report.ts'
import { normalize } from './text.ts'

const USAGE = `usage: k2f --clippings <My Clippings.txt> --book <book.azw3> [options]

  --clippings <path>  the Kindle clippings file
                      (default: $CLIPPINGS_FILE)
  --book <path>       the AZW3 the highlights were taken from
  --out <path>        where to write; "-" for stdout
                      (default: ./Annotations for "<title>".json)
  --title <string>    take clippings under this title instead of matching the
                      book's own; repeatable, for books the Kindle re-registered
  --color <name>      highlight colour (default: yellow)
  --help

exit status: 0 everything converted, 1 something was left out, 2 nothing to do`

/** Exit statuses. `Incomplete` still writes a file; `Failed` never does. */
const enum Status {
    Ok = 0,
    Incomplete = 1,
    Failed = 2,
}

const fold = (s: string) => normalize(s).text.toLocaleLowerCase()

/** Clippings belonging to this Book, by explicit `--title` or by the Book's own. */
function selectClippings(
    clippings: readonly Clipping[],
    bookTitle: string,
    titles: readonly string[],
): Clipping[] {
    const wanted = new Set((titles.length ? titles : [bookTitle]).map(fold))
    return clippings.filter((c) =>
        wanted.has(fold(c.bookTitle)) || wanted.has(fold(c.clippingTitle))
    )
}

/** Names the Clippings File when `--clippings` is not given. */
export const CLIPPINGS_ENV = 'CLIPPINGS_FILE'

/**
 * The Clippings File to read. The same file serves every book on the device, so
 * it is worth setting once in a shell profile rather than passing every time.
 */
export function clippingsPath(flag: string | undefined): string | undefined {
    return flag || Deno.env.get(CLIPPINGS_ENV) || undefined
}

/** Foliate's own naming convention for an exported annotation file. */
function defaultOutPath(title: string): string {
    return `./Annotations for “${title.replace(/[/\\]/g, '-')}”.json`
}

/**
 * Whether the file should go to stdout.
 *
 * `parseArgs` follows the convention that a bare `-` is a positional argument
 * rather than an option value, so `--out -` never reaches `args.out` — it
 * arrives as an empty string with the dash in `_`. Read it off the argv instead.
 */
export function wantsStdout(argv: readonly string[]): boolean {
    return argv.includes('--out=-') || argv.some((a, i) => a === '-' && argv[i - 1] === '--out')
}

async function main(argv: string[]): Promise<Status> {
    const args = parseArgs(argv, {
        string: ['clippings', 'book', 'out', 'title', 'color'],
        boolean: ['help'],
        collect: ['title'],
        default: { color: 'yellow' },
    })

    if (args.help) {
        console.log(USAGE)
        return Status.Ok
    }
    const clippingsFile = clippingsPath(args.clippings)
    if (!clippingsFile || !args.book) {
        if (clippingsFile || args.book) {
            console.error(
                `k2f: --book is required, and --clippings unless $${CLIPPINGS_ENV} is set\n`,
            )
        }
        console.error(USAGE)
        return Status.Failed
    }

    const book = await openBook(args.book)
    const clippings = parseClippings(await Deno.readTextFile(clippingsFile))
    const titles = args.title as string[]
    const mine = selectClippings(clippings, book.metadata.title, titles)

    if (!mine.length) {
        const wanted = titles.length ? titles.join(', ') : book.metadata.title
        console.error(`k2f: no clippings for "${wanted}". Titles in this file:\n`)
        for (const title of new Set(clippings.map((c) => c.clippingTitle))) {
            console.error(`  ${title}`)
        }
        console.error('\nPass --title to pick one.')
        return Status.Failed
    }

    const report = new Report()
    const file = convert(book, mine, { color: args.color }, report)

    if (!file.annotations.length) {
        console.error(`k2f: none of the ${mine.length} clippings could be placed in the book`)
        console.error(report.format())
        return Status.Failed
    }

    const json = JSON.stringify(file, null, 2) + '\n'
    const out = wantsStdout(argv) ? null : args.out || defaultOutPath(book.metadata.title)
    if (out === null) {
        // `write` is free to take less than the whole buffer.
        const bytes = new TextEncoder().encode(json)
        for (let n = 0; n < bytes.length;) n += await Deno.stdout.write(bytes.subarray(n))
    } else await Deno.writeTextFile(out, json)

    console.error(report.format())
    if (out !== null) console.error(`wrote ${out}`)
    return report.dropped ? Status.Incomplete : Status.Ok
}

if (import.meta.main) {
    try {
        Deno.exit(await main(Deno.args))
    } catch (error) {
        console.error(`k2f: ${error instanceof Error ? error.message : error}`)
        Deno.exit(Status.Failed)
    }
}
