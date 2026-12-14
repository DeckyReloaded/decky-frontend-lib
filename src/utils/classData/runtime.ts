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

/**
 * Returns a function that repairs a static table against Steam's live class modules (unminified
 * name -> hashed class): hashes that no longer exist are replaced and names missing from the table
 * are added, both from the live modules that share the most names with the table.
 */
export function createClassFiller(live: ClassTable[]): (table: ClassTable | undefined) => any {
  const known = new Set<string>();
  for (const m of live) for (const v of Object.values(m)) for (const c of v.split(' ')) known.add(c);

  return (table) => {
    const out: ClassTable = { ...(table ?? {}) };
    const names = Object.keys(out);
    if (!live.length || !names.length) return out;

    const ranked = live
      .map((m) => ({ m, overlap: names.filter((n) => n in m).length }))
      .filter((r) => r.overlap >= Math.min(2, names.length))
      .sort((a, b) => b.overlap - a.overlap);
    if (!ranked.length) return out;

    for (const name of names) {
      if (out[name].split(' ').every((c) => known.has(c))) continue;
      const source = ranked.find((r) => typeof r.m[name] == 'string');
      if (source) out[name] = source.m[name];
    }

    // Only the best match adds names, and only when it clearly is the same module.
    const best = ranked[0];
    if (best.overlap * 2 >= names.length) {
      for (const name in best.m) if (!(name in out)) out[name] = best.m[name];
    }
    return out;
  };
}
