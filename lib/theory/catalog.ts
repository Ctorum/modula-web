export type CatalogEntry = { chord_id: string; instrument: "piano" | "guitar"; positions: (number | null)[]; name: string };

type Catalog = {
  guitar: Record<string, (number | null)[][]> | null;
  piano: Record<string, { name: string; midis: number[] }[]>;
};

export const catalog: Catalog = { guitar: null, piano: {} };

export function setCatalog(entries: CatalogEntry[]) {
  const guitar: NonNullable<Catalog["guitar"]> = {};
  const piano: Catalog["piano"] = {};
  for (const e of entries) {
    if (e.instrument === "guitar") (guitar[e.chord_id] ??= []).push(e.positions);
    else (piano[e.chord_id] ??= []).push({ name: e.name || "Cadastrada", midis: e.positions as number[] });
  }
  catalog.guitar = Object.keys(guitar).length ? guitar : null;
  catalog.piano = piano;
}
