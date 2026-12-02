export type ConceptId =
  | "funcoes" | "cadencia-autentica" | "plagal" | "deceptiva" | "dominante-secundario" | "tritono"
  | "emprestimo" | "mediante" | "passagem" | "napolitana" | "pivo" | "modulacao-direta";

export type Concept = { title: string; text: string; example: { chords: string[]; note: string } };

export const CONCEPTS: Record<ConceptId, Concept> = {
  funcoes: {
    title: "Funções harmônicas",
    text: "Cada acorde de um tom tem um papel. Tônica é o repouso, subdominante é o caminho que se afasta dele, dominante é a tensão que pede volta. A maior parte das progressões é essa conversa entre os três.",
    example: { chords: ["C", "F", "G7", "C"], note: "Tônica, subdominante, dominante, tônica." },
  },
  "cadencia-autentica": {
    title: "Cadência autêntica (V para I)",
    text: "O dominante contém o trítono entre a terça e a sétima. Esse intervalo é instável e se resolve por movimento de meio tom, o que leva direto à tônica. É a resolução mais forte da música tonal.",
    example: { chords: ["Dm7", "G7", "Cmaj7"], note: "ii, V, I: a base do jazz e de boa parte do pop." },
  },
  plagal: {
    title: "Cadência plagal (IV para I)",
    text: "Sem trítono, sem tensão de dominante: a subdominante volta à tônica de forma suave. É o “amém” das igrejas. Em tom maior, trocar IV por iv (menor) deixa a volta mais melancólica.",
    example: { chords: ["C", "F", "C"], note: "Repouso macio, sem empurrão." },
  },
  deceptiva: {
    title: "Cadência deceptiva",
    text: "O dominante cria a expectativa de chegar à tônica e, em vez disso, vai para o acorde de relativo (vi). Compartilha duas notas com a tônica, então soa quase certo, mas muda o rumo.",
    example: { chords: ["C", "G7", "Am"], note: "Você esperava C, ouviu Am." },
  },
  "dominante-secundario": {
    title: "Dominante secundário",
    text: "Qualquer acorde do tom pode ser “tonicizado”: antes dele, coloca-se o seu próprio dominante (um 7 uma quinta acima). O alvo soa como tônica por um instante, sem a música sair do tom.",
    example: { chords: ["C", "A7", "Dm", "G7", "C"], note: "A7 é o V7 de Dm (V7/ii)." },
  },
  tritono: {
    title: "Substituição de trítono",
    text: "Dois dominantes cujas raízes estão a um trítono de distância compartilham o mesmo trítono interno (terça e sétima trocam de lugar). Por isso um pode substituir o outro, e o baixo passa a descer meio tom em vez de uma quarta.",
    example: { chords: ["Dm7", "D♭7", "Cmaj7"], note: "D♭7 no lugar de G7." },
  },
  emprestimo: {
    title: "Empréstimo modal",
    text: "Pegar acordes do modo paralelo (mesma tônica, outro modo). Em C maior, Fm, A♭ e B♭ vêm de C menor. O tom continua o mesmo, mas ganha uma cor mais escura.",
    example: { chords: ["C", "Fm", "C"], note: "iv emprestado do menor paralelo." },
  },
  mediante: {
    title: "Mediante cromática",
    text: "Acordes cujas raízes estão a uma terça de distância, sem relação funcional, mas com uma ou duas notas em comum. Soam como uma mudança de cenário, comum em trilhas de cinema.",
    example: { chords: ["C", "A♭", "C"], note: "Terça menor abaixo: raiz distante, nota em comum (C)." },
  },
  passagem: {
    title: "Diminuto de passagem",
    text: "Um dim7 meio tom acima de um acorde conduz, também por meio tom, ao grau seguinte. Ele não dá função nova: serve de ponte cromática entre dois acordes do tom.",
    example: { chords: ["C", "C♯dim7", "Dm7", "G7", "C"], note: "C♯dim7 liga C a Dm7." },
  },
  napolitana: {
    title: "Napolitana (♭II)",
    text: "Um acorde maior meio tom acima da tônica, usado como subdominante colorida antes do dominante. Tem o baixo a meio tom do dominante, o que cria uma queda dramática.",
    example: { chords: ["C", "F", "D♭", "G7", "C"], note: "D♭ antes de G7." },
  },
  pivo: {
    title: "Modulação por acorde pivô",
    text: "Um acorde que existe nos dois tons serve de dobradiça: você o ouve com a função do tom antigo e, em seguida, o reinterpreta no novo. Depois, o dominante do novo tom confirma a mudança.",
    example: { chords: ["C", "Am", "D7", "G"], note: "Am é vi em C e ii em G." },
  },
  "modulacao-direta": {
    title: "Modulação direta",
    text: "Sem acorde em comum: vai-se direto ao dominante do novo tom. A surpresa faz parte do efeito. Funciona bem quando o dominante novo está a meio tom ou a um trítono do que vinha antes.",
    example: { chords: ["C", "G7", "C", "E♭7", "A♭"], note: "E♭7 é o V7 de A♭: o tom muda sem aviso." },
  },
};
