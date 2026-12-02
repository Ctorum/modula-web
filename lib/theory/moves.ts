import { Q, chordEq, chordId, chordPcs, chordText, tritone, type Chord, type QId } from "./chord.ts";
import type { ConceptId } from "./concepts.ts";
import { analyze, borrowedFn, diatonicChords, dimIdx, roman, SCALE, type Analysis, type Fn } from "./key.ts";
import { keyName, mod, noteName, type Key, type Prefs } from "./names.ts";

export type GroupId = "resolve" | "segue" | "tonicaliza" | "surpreende" | "empresta" | "modula";

export const GROUPS: { id: GroupId; title: string; hint: string }[] = [
  { id: "resolve", title: "Resolve", hint: "Chega ao repouso do tom." },
  { id: "segue", title: "Segue", hint: "Caminha dentro do tom, sem resolver." },
  { id: "tonicaliza", title: "Tonicaliza", hint: "Dominantes secundários e substituição de trítono." },
  { id: "surpreende", title: "Surpreende", hint: "Cadência deceptiva, mediantes e acordes de passagem." },
  { id: "empresta", title: "Empresta", hint: "Acordes do modo paralelo, com cor nova." },
  { id: "modula", title: "Modula", hint: "Caminhos para outros tons, com ou sem acorde pivô." },
];

export type Move = {
  id: string;
  chord: Chord;
  group: GroupId;
  roman: string;
  fn: Fn;
  /** 0 repouso, 1 caminho, 2 tensão, 3 instável */
  tension: 0 | 1 | 2 | 3;
  why: string;
  more: string;
  concept: ConceptId;
  common: string;
  bass: string;
  also: string[];
  weight: number;
  modKey?: Key;
  pivot?: boolean;
};

const INTERVAL = ["", "meio tom", "um tom", "uma terça menor", "uma terça maior", "uma quarta", "um trítono"];
const bassMotion = (a: number, b: number) => {
  const up = mod(b - a);
  if (up === 0) return "O baixo se mantém.";
  const down = 12 - up;
  return `O baixo ${up <= down ? "sobe" : "desce"} ${INTERVAL[Math.min(up, down)]}.`;
};

const DEG_W = {
  major: [50, 70, 30, 85, 90, 75, 20],
  minor: [50, 30, 60, 80, 40, 70, 70],
};
const SEC_W = { major: [0, 60, 40, 70, 80, 70, 0], minor: [0, 0, 60, 60, 40, 55, 50] };
const MOTION: Record<number, number> = { 5: 30, 7: 10, 9: 15, 2: 10, 10: 10, 3: 5, 4: 5, 11: 5 };

const PAIR: Record<string, [string, string]> = {
  SD: ["Prepara o dominante: a tensão sobe antes de resolver.", "Da subdominante para o dominante: a sequência S, D, T é a espinha dorsal da harmonia tonal. O dominante cria a pergunta que a tônica responde."],
  TS: ["Sai do repouso e abre caminho.", "Da tônica para a subdominante: o ouvido passa a esperar o que vem a seguir. A harmonia “decola”, sem ainda criar tensão forte."],
  TD: ["Vai direto à tensão, sem preparo.", "Da tônica direto ao dominante: pula a etapa intermediária. É um movimento firme, bom para finalizar frases."],
  TT: ["Repouso com outra cor.", "Troca a tônica por um acorde de função parecida (relativo ou mediante). A sensação de estabilidade continua, mas o som muda de cor."],
  DS: ["Retrocede: a tensão alivia sem resolver.", "Do dominante de volta à subdominante: é um recuo. Soa como voltar um passo antes de seguir."],
  DD: ["Prolonga a tensão.", "Dois acordes de função dominante em sequência: a tensão se mantém e a resolução fica adiada."],
  ST: ["Repouso parcial em uma tônica substituta.", "Da subdominante a um acorde de função tônica que não é a tônica principal: chega perto do repouso, sem fechar a frase."],
  SS: ["Troca de cor dentro da subdominante.", "Dois acordes da região de subdominante: o caminho continua aberto e nada se resolve ainda."],
  DT: ["Resolve em uma tônica substituta.", "O dominante resolve em um acorde de função tônica, mas não na tônica principal."],
};

export function movesFrom(cur: Chord, key: Key, p: Prefs): Move[] {
  const sev = p.sevenths === "sevenths" || (p.sevenths === "auto" && Q[cur.q].seventh);
  const a: Analysis = analyze(cur, key);
  const cn = (c: Chord) => chordText(c, p);
  const nn = (pc: number) => noteName(pc, p);
  const kn = (k: Key) => keyName(k, p);
  const mode = key.mode;
  const degs = diatonicChords(key, sev);
  const out = new Map<string, Move>();

  const add = (
    chord: Chord,
    o: {
      group: GroupId; weight: number; why: string; more: string; concept: ConceptId;
      roman?: string; fn?: Fn; tension?: 0 | 1 | 2 | 3; modKey?: Key; pivot?: boolean;
    },
  ) => {
    if (chordEq(chord, cur)) return;
    const id = o.modKey ? `${chordId(chord)}~${o.modKey.tonic}${o.modKey.mode}` : chordId(chord);
    const an = analyze(chord, key);
    const fn = o.fn ?? (an.kind === "borrowed" ? "B" : an.fn);
    const common = chordPcs(cur).filter((x) => chordPcs(chord).includes(x));
    const prev = out.get(id);
    if (prev) {
      prev.also.push(`${o.roman ?? an.roman} (${GROUPS.find((g) => g.id === o.group)!.title.toLowerCase()}): ${o.why}`);
      return;
    }
    out.set(id, {
      id, chord, group: o.group, roman: o.roman ?? an.roman, fn,
      tension: o.tension ?? (fn === "T" ? 0 : fn === "S" ? 1 : fn === "B" ? 1 : 2),
      why: o.why, more: o.more, concept: o.concept,
      common: common.length ? `Notas em comum: ${[...new Set(common)].map(nn).join(", ")}.` : "Nenhuma nota em comum.",
      bass: bassMotion(cur.root, chord.root),
      also: [], weight: o.weight, modKey: o.modKey, pivot: o.pivot,
    });
  };

  // ---- diatônicos: resolve, segue, deceptiva ----
  const curIdx = a.kind === "diatonic" ? a.idx! : -1;
  const trit = tritone(cur);
  for (const d of degs) {
    if (a.kind === "diatonic" && d.chord.root === cur.root) continue;
    const dn = cn(d.chord), cc = cn(cur);
    const base = { roman: d.roman, fn: d.fn };
    if (a.targetPc !== undefined && d.chord.root === a.targetPc) {
      const sec = a.kind === "secondary";
      add(d.chord, {
        ...base, group: "resolve", weight: 100,
        concept: a.kind === "tritone" ? "tritono" : a.kind === "passing" ? "passagem" : "dominante-secundario",
        why: sec ? `${cc} é o V7 de ${dn}: aponta para ele como se fosse a tônica.` : a.kind === "tritone" ? `Substituta de trítono: desce meio tom até ${dn}.` : `Passagem cromática: chega a ${dn} por meio tom.`,
        more: sec
          ? `${cc} está uma quinta acima de ${dn}, então age como o dominante dele (${a.roman}). Por um instante, ${dn} soa como tônica, sem que o tom mude.`
          : a.kind === "tritone"
            ? `${cc} divide o trítono com o V7 de ${dn} e resolve descendo meio tom em vez de uma quarta.`
            : `${cc} é um diminuto que sobe meio tom e conduz ao grau seguinte, ${dn}.`,
      });
    } else if (a.kind === "diatonic" && a.fn === "D" && (curIdx === 4 || curIdx === 6)) {
      if (d.idx === 0) {
        add(d.chord, {
          ...base, group: "resolve", weight: curIdx === 4 ? 100 : 90, concept: "cadencia-autentica",
          why: `${dn} é o repouso do tom: ${cc} puxa para cá.`,
          more: `Em ${kn(key)}, ${cc} (${a.roman}) concentra a tensão${trit ? `: ${nn(trit[0])} e ${nn(trit[1])} formam um trítono, que pede resolução` : ""}. ${dn} (${d.roman}) é a tônica. É a cadência autêntica, a resolução mais forte da harmonia tonal.`,
        });
        continue;
      }
      if (d.idx === 5) {
        add(d.chord, {
          ...base, group: "surpreende", weight: 85, concept: "deceptiva", tension: 0,
          why: `Cadência deceptiva: esperava ${cn({ root: key.tonic, q: mode === "major" ? "maj" : "min" })}, chegou ${dn}.`,
          more: `${dn} (${d.roman}) compartilha duas notas com a tônica, então soa quase como resolução, mas muda o rumo da frase.`,
        });
        continue;
      }
      pushSegue(d);
    } else if (d.idx === 0 && curIdx !== 0) {
      const plagal = a.fn === "S";
      add(d.chord, {
        ...base, group: "resolve", weight: plagal ? 80 : 60, concept: plagal ? "plagal" : "funcoes",
        why: plagal ? "Cadência plagal: o “amém”, suave e sem dominante." : "Volta ao repouso do tom.",
        more: plagal
          ? `De ${a.roman} para ${d.roman}: a subdominante volta à tônica sem trítono. Resolve, mas com menos urgência que o dominante.`
          : `${dn} é a tônica de ${kn(key)}: o ponto de chegada, onde a harmonia descansa.`,
      });
    } else pushSegue(d);
  }

  function pushSegue(d: (typeof degs)[number]) {
    const cf: string = a.kind === "diatonic" ? a.fn : a.fn === "B" || a.kind === "borrowed" ? borrowedFn(cur, key) : "X";
    const [why, more] = PAIR[cf + d.fn] ?? [`Volta ao tom por ${cn(d.chord)}.`, `${cn(cur)} está fora do tom ou em função ambígua; ${cn(d.chord)} (${d.roman}) devolve a música à tonalidade.`];
    const harmonicV = mode === "minor" && d.idx === 4 && Q[d.chord.q].fam !== "min";
    const w = (harmonicV ? 95 : DEG_W[mode][d.idx]) + (MOTION[mod(d.chord.root - cur.root)] ?? 0) + (cf === "S" && d.fn === "D" ? 30 : cf === "T" && d.fn === "S" ? 15 : cf === "T" && d.fn === "D" ? 10 : cf === "D" && d.fn === "S" ? -20 : 0);
    add(d.chord, {
      roman: d.roman, fn: d.fn, group: "segue", weight: w, concept: "funcoes",
      why, more: `${more} (${a.roman} para ${d.roman}.)`,
    });
  }

  // ---- tonicaliza: dominantes secundários e substituta de trítono ----
  const natural = diatonicChords(key, false, false);
  for (const d of natural) {
    const w = SEC_W[mode][d.idx];
    if (w) {
      const chord: Chord = { root: mod(d.chord.root + 7), q: "dom7" };
      if (analyze(chord, key).kind !== "diatonic") {
        add(chord, {
          group: "tonicaliza", weight: w + (a.fn === "T" ? 10 : 0), concept: "dominante-secundario", roman: `V7/${d.roman}`, fn: "D",
          why: `V7 de ${cn(d.chord)}: faz ${cn(d.chord)} soar como destino.`,
          more: `${cn(chord)} está uma quinta acima de ${cn(d.chord)} (${d.roman}). Ele toma emprestada a dominante desse grau e o tonicaliza, sem sair de ${kn(key)}.`,
        });
      }
    }
    if (d.idx !== dimIdx(key)) {
      const t = mod(d.chord.root + 1);
      const chord: Chord = { root: t, q: "dom7" };
      if (analyze(chord, key).kind !== "diatonic") {
        add(chord, {
          group: "tonicaliza", weight: (w || 50) * 0.5, concept: "tritono", roman: `subV7/${d.roman}`, fn: "D",
          why: `Substituta de trítono de ${cn({ root: mod(d.chord.root + 7), q: "dom7" })}: desce meio tom até ${cn(d.chord)}.`,
          more: `${cn(chord)} compartilha o trítono ${nn(d.chord.root + 11)} e ${nn(d.chord.root + 5)} com o V7 de ${cn(d.chord)}. O baixo desce meio tom, num movimento mais suave que o da quarta.`,
        });
      }
    }
  }

  // ---- empresta: modo paralelo ----
  const par: Key = { tonic: key.tonic, mode: mode === "major" ? "minor" : "major" };
  const BORROW_LIST: { rel: number; tri: QId; sev: QId; w: number }[] =
    mode === "major"
      ? [
          { rel: 5, tri: "min", sev: "min7", w: 80 }, { rel: 8, tri: "maj", sev: "maj7", w: 70 }, { rel: 10, tri: "maj", sev: "dom7", w: 70 },
          { rel: 3, tri: "maj", sev: "maj7", w: 45 }, { rel: 2, tri: "dim", sev: "m7b5", w: 45 }, { rel: 0, tri: "min", sev: "min7", w: 30 },
        ]
      : [
          { rel: 5, tri: "maj", sev: "dom7", w: 55 }, { rel: 2, tri: "min", sev: "min7", w: 45 }, { rel: 0, tri: "maj", sev: "maj7", w: 40 },
        ];
  for (const b of BORROW_LIST) {
    const chord: Chord = { root: mod(key.tonic + b.rel), q: sev ? b.sev : b.tri };
    if (analyze(chord, key).kind === "diatonic") continue;
    const r = roman(key, chord);
    add(chord, {
      group: "empresta", weight: b.w, concept: "emprestimo", fn: "B", tension: 1,
      why: `${r} do modo paralelo (${kn(par)}): ${mode === "major" ? "escurece" : "ilumina"} o tom.`,
      more: `${cn(chord)} (${r}) vem de ${kn(par)}, que tem a mesma tônica. A mistura de modos muda a cor sem sair de ${kn(key)}.`,
    });
  }

  // ---- surpreende: mediantes, passagem, napolitana ----
  const fam = Q[cur.q].fam;
  for (const iv of [3, 4, 8, 9]) {
    const chord: Chord = { root: mod(cur.root + iv), q: fam === "maj" || fam === "min" ? cur.q : "maj" };
    const n = chordPcs(cur).filter((x) => chordPcs(chord).includes(x)).length;
    add(chord, {
      group: "surpreende", weight: 40 + n * 5, concept: "mediante", tension: 2,
      why: `Mediante cromática: raiz ${INTERVAL[Math.min(iv, 12 - iv)]} ${iv < 6 ? "acima" : "abaixo"}, sem relação funcional.`,
      more: `${cn(chord)} está a uma terça de ${cn(cur)}. Não pertence a nenhuma função do tom, mas ${n ? `divide ${n} nota${n > 1 ? "s" : ""} com ele` : "soa como corte de cena"}. Soa como mudança de cenário.`,
    });
  }
  if (cur.q !== "dim7" && cur.q !== "dim" && SCALE[mode].includes(mod(cur.root + 2 - key.tonic))) {
    const chord: Chord = { root: mod(cur.root + 1), q: "dim7" };
    const next = degs.find((d) => d.chord.root === mod(cur.root + 2));
    if (next)
      add(chord, {
        group: "surpreende", weight: 35, concept: "passagem", roman: `${roman(key, chord)} (passagem)`, fn: "X", tension: 2,
        why: `Diminuto de passagem: sobe meio tom e conduz a ${cn(next.chord)}.`,
        more: `${cn(chord)} fica meio tom acima de ${cn(cur)} e meio tom abaixo de ${cn(next.chord)}. Liga os dois por movimento cromático.`,
      });
  }
  if (a.fn === "S" && a.kind !== "outside") {
    const chord: Chord = { root: mod(key.tonic + 1), q: "maj" };
    add(chord, {
      group: "surpreende", weight: 60, concept: "napolitana", roman: "♭II", fn: "S", tension: 2,
      why: "Napolitana: subdominante colorida antes do dominante.",
      more: `${cn(chord)} (♭II) está meio tom acima da tônica. Funciona como subdominante e leva ao dominante com um baixo que cai a meio tom.`,
    });
  }

  // ---- modula ----
  const N: { key: Key; label: string; dist: number }[] =
    mode === "major"
      ? [
          { key: { tonic: mod(key.tonic + 7), mode: "major" }, label: "a dominante", dist: 1 },
          { key: { tonic: mod(key.tonic + 5), mode: "major" }, label: "a subdominante", dist: 1 },
          { key: { tonic: mod(key.tonic + 9), mode: "minor" }, label: "o relativo menor", dist: 0 },
          { key: { tonic: key.tonic, mode: "minor" }, label: "o paralelo menor", dist: 2 },
          { key: { tonic: mod(key.tonic + 4), mode: "minor" }, label: "o relativo da dominante", dist: 2 },
          { key: { tonic: mod(key.tonic + 2), mode: "minor" }, label: "o segundo grau menor", dist: 2 },
          { key: { tonic: mod(key.tonic + 2), mode: "major" }, label: "um tom acima", dist: 3 },
          { key: { tonic: mod(key.tonic + 1), mode: "major" }, label: "meio tom acima", dist: 4 },
        ]
      : [
          { key: { tonic: mod(key.tonic + 3), mode: "major" }, label: "o relativo maior", dist: 0 },
          { key: { tonic: mod(key.tonic + 7), mode: "minor" }, label: "a dominante menor", dist: 1 },
          { key: { tonic: mod(key.tonic + 5), mode: "minor" }, label: "a subdominante menor", dist: 1 },
          { key: { tonic: key.tonic, mode: "major" }, label: "o paralelo maior", dist: 2 },
          { key: { tonic: mod(key.tonic + 10), mode: "major" }, label: "o sétimo grau maior", dist: 2 },
          { key: { tonic: mod(key.tonic + 2), mode: "minor" }, label: "um tom acima", dist: 3 },
          { key: { tonic: mod(key.tonic + 1), mode: "minor" }, label: "meio tom acima", dist: 4 },
        ];
  for (const n of N) {
    const k2 = n.key;
    const v7: Chord = { root: mod(k2.tonic + 7), q: "dom7" };
    const tonic: Chord = { root: k2.tonic, q: sev ? (k2.mode === "major" ? "maj7" : "min7") : k2.mode === "major" ? "maj" : "min" };
    const curIsV = chordEq(cur, v7) || (cur.q === "dom7" && cur.root === v7.root);
    const a2 = analyze(cur, k2);
    const pivot = a2.kind === "diatonic";
    const dest = curIsV ? tonic : v7;
    const K2 = kn(k2);
    add(dest, {
      group: "modula", weight: 100 - n.dist * 10 + (pivot ? 15 : 0), concept: pivot ? "pivo" : "modulacao-direta",
      roman: curIsV ? `I de ${K2}` : `V7 de ${K2}`, fn: "M", tension: curIsV ? 0 : 2, modKey: k2, pivot,
      why: pivot ? `Pivô: ${cn(cur)} é ${a2.roman} em ${K2}. Rumo a ${K2}.` : `Direto para ${K2}, sem acorde em comum.`,
      more: curIsV
        ? `${cn(cur)} é o V7 de ${K2}. Resolvê-lo em ${cn(tonic)} estabelece ${K2} como novo centro (${n.label} de ${kn(key)}).`
        : pivot
          ? `${cn(cur)} existe nos dois tons: é ${a.roman} em ${kn(key)} e ${a2.roman} em ${K2} (${n.label}). Ouvido como ${a2.roman}, ele aponta para ${cn(v7)}, o V7 de ${K2}, que confirma a nova tônica ${cn(tonic)}.`
          : `${cn(cur)} não pertence a ${K2} (${n.label}). ${cn(v7)} é o V7 de ${K2} e puxa direto para ${cn(tonic)}: a modulação acontece sem acorde pivô.`,
    });
  }

  const order = GROUPS.map((g) => g.id);
  return [...out.values()].sort((x, y) => order.indexOf(x.group) - order.indexOf(y.group) || y.weight - x.weight);
}
