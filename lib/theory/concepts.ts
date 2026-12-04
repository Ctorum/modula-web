export type ConceptId =
  | "funcoes" | "cadencia-autentica" | "plagal" | "deceptiva" | "dominante-secundario" | "tritono"
  | "emprestimo" | "mediante" | "passagem" | "napolitana" | "pivo" | "modulacao-direta";

export type Concept = { title: string; text: string; example: { chords: string[]; note: string; sharp?: boolean } };

export const CONCEPTS: Record<ConceptId, Concept> = {
  funcoes: {
    title: "Funções: repouso, afastamento e tensão",
    text: "Dentro de um tom, cada acorde tem um papel, chamado função. A tônica (o I; em C maior, C) soa como repouso. A subdominante (o IV, F) se afasta dele. A dominante (o V, G ou G7) cria tensão que pede a volta. Muitas músicas são uma conversa entre esses três papéis.",
    example: { chords: ["C", "F", "G7", "C"], note: "Repouso (C), afastamento (F), tensão (G7), repouso (C)." },
  },
  "cadencia-autentica": {
    title: "Cadência autêntica (V para I)",
    text: "Cadência é uma sequência que encerra uma frase musical. Aqui o V7 vai para o I. O G7 tem um trítono entre a terça (B) e a sétima (F), um intervalo instável: B sobe um semitom para C e F desce um semitom para E. É uma das chegadas mais fortes que existem.",
    example: { chords: ["Dm7", "G7", "Cmaj7"], note: "Dm7, G7, Cmaj7 são os graus ii, V e I, uma sequência muito comum no jazz e no pop." },
  },
  plagal: {
    title: "Cadência plagal (IV para I)",
    text: "O IV volta direto para o I. Não há trítono, por isso a chegada é suave: é o som do “amém” das igrejas. Se o IV virar menor (Fm em C maior), a volta fica mais melancólica.",
    example: { chords: ["C", "F", "C"], note: "Uma volta macia, sem empurrão." },
  },
  deceptiva: {
    title: "Cadência deceptiva (V para vi)",
    text: "O V7 faz esperar o I, mas vai para o vi (em C maior, Am). Am tem duas notas em comum com C (C e E), então soa quase como a chegada esperada e muda o rumo.",
    example: { chords: ["C", "G7", "Am"], note: "Você espera C e ouve Am." },
  },
  "dominante-secundario": {
    title: "Dominante secundário",
    text: "É um dominante emprestado para preparar outro acorde que não seja o I. Pegue o acorde de destino e toque antes dele o acorde 7 que fica uma quinta acima. Para chegar em Dm, A7. O destino ganha ar de chegada por um instante, sem a música mudar de tom. A cifra V7/ii se lê “o V7 do ii”.",
    example: { chords: ["C", "A7", "Dm", "G7", "C"], note: "A7 prepara o Dm.", sharp: true },
  },
  tritono: {
    title: "Substituição de trítono",
    text: "G7 e D♭7 estão a um trítono um do outro e dividem as duas notas que criam a tensão: B (escrito C♭ no D♭7) e F. Por isso D♭7 pode entrar no lugar de G7, e o baixo passa a descer de semitom em semitom: D, D♭, C.",
    example: { chords: ["Dm7", "D♭7", "Cmaj7"], note: "D♭7 no lugar do G7." },
  },
  emprestimo: {
    title: "Empréstimo modal",
    text: "É usar por um momento acordes do tom menor que começa na mesma nota. Em C maior, Fm, A♭ e B♭ vêm de C menor. A referência continua sendo C, com uma cor mais escura.",
    example: { chords: ["C", "Fm", "C"], note: "Fm é o iv, emprestado de C menor." },
  },
  mediante: {
    title: "Mediante cromática",
    text: "Dois acordes com fundamentais a uma terça de distância, em que o segundo traz pelo menos uma nota de fora do tom. De C para A♭, a nota C continua e as outras mudam de semitom. O efeito é de mudança de cenário, comum em trilhas de cinema.",
    example: { chords: ["C", "A♭", "C"], note: "A♭ está uma terça maior abaixo de C; a nota C fica." },
  },
  passagem: {
    title: "Diminuto de passagem",
    text: "É um acorde dim7 colocado entre dois acordes do tom, com o baixo andando de semitom em semitom. C♯dim7 liga C a Dm7: o baixo faz C, C♯, D.",
    example: { chords: ["C", "C♯dim7", "Dm7", "G7", "C"], note: "C♯dim7 é a ponte entre C e Dm7.", sharp: true },
  },
  napolitana: {
    title: "Napolitana (♭II)",
    text: "Um acorde maior construído meio tom acima da primeira nota do tom (em C maior, D♭). Costuma vir antes do V. Suas notas D♭ e A♭ ficam meio tom acima de C e G, o que dá a cor dramática.",
    example: { chords: ["C", "F", "D♭", "G7", "C"], note: "D♭ aparece antes do G7." },
  },
  pivo: {
    title: "Mudar de tom com acorde pivô",
    text: "Modulação é mudar de tom. O acorde pivô existe no tom antigo e no novo e serve de dobradiça. Am é o vi de C maior e o ii de G maior. Depois dele, o V do tom novo (D7) confirma a mudança.",
    example: { chords: ["C", "Am", "D7", "G"], note: "Am é a dobradiça; D7 confirma a chegada em G.", sharp: true },
  },
  "modulacao-direta": {
    title: "Modulação direta",
    text: "Mudar de tom sem acorde de ligação: vai-se direto ao V7 do tom novo e dele ao novo I. A surpresa faz parte do efeito.",
    example: { chords: ["C", "G7", "C", "E♭7", "A♭"], note: "E♭7 aparece sem aviso e leva para A♭." },
  },
};
