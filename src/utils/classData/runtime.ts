// Runtime helpers for the generated class tables in ./index.ts. Not re-exported.

type ClassTable = Record<string, string>;

/**
 * Picks the newest table not newer than the running Steam build. A missing, unparsable or older
 * CLSTAMP gets the newest table instead of an import-time throw.
 */
export function pickClassVersion(versions: number[], clstamp: string | undefined): number {
  const sorted = [...versions].sort((a, b) => a - b);
  const ver = parseInt(clstamp ?? '');
  const match = sorted.filter((v) => v <= ver).pop();
  if (match !== undefined) return match;
  const newest = sorted[sorted.length - 1];
  console.warn(`[DFL:classData] no class table for CLSTAMP ${clstamp}, using ${newest}`);
  return newest;
}

/** Every class name in the document's style sheets; sheets that cannot be read are skipped. */
export function cssClasses(doc: { styleSheets: ArrayLike<any> } | undefined = globalThis.document): Set<string> {
  const out = new Set<string>();
  for (const sheet of Array.from(doc?.styleSheets ?? [])) {
    let rules: ArrayLike<{ cssText: string }>;
    try {
      rules = sheet.cssRules;
    } catch {
      continue; // another origin's sheet
    }
    for (const rule of Array.from(rules ?? [])) {
      for (const m of rule.cssText.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) out.add(m[1]);
    }
  }
  return out;
}

/**
 * Returns a function that repairs a static table against Steam's live class modules (unminified
 * name -> hashed class). A hash is replaced only when it is in no live class module and not in
 * `css` (the live style sheets' classes, read once and only then), and only from a module that
 * clearly is the table's: it has most of the table's names. That module also adds the names the
 * table lacks. A hash that exists live is never overwritten.
 */
export function createClassFiller(
  live: ClassTable[],
  css: () => Iterable<string> = () => [],
): (table: ClassTable | undefined) => any {
  const known = new Set<string>();
  for (const m of live) for (const v of Object.values(m)) for (const c of v.split(' ')) known.add(c);
  let cssRead = false;
  const isLive = (c: string) => {
    if (known.has(c)) return true;
    if (!cssRead) {
      cssRead = true;
      for (const k of css()) known.add(k);
    }
    return known.has(c);
  };

  return (table) => {
    const out: ClassTable = { ...(table ?? {}) };
    const names = Object.keys(out);
    if (!live.length || !names.length) return out;

    const same = live
      .map((m) => ({ m, overlap: names.filter((n) => n in m).length }))
      .filter((r) => r.overlap * 2 > names.length)
      .sort((a, b) => b.overlap - a.overlap);
    if (!same.length) return out;

    for (const name of names) {
      if (out[name].split(' ').every(isLive)) continue;
      const source = same.find((r) => typeof r.m[name] == 'string');
      if (source) out[name] = source.m[name];
    }
    for (const name in same[0].m) if (!(name in out)) out[name] = same[0].m[name];
    return out;
  };
}
