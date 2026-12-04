/** Lições da tela Acordes. Cifras em texto passam pelo parseChord; `frets` é o desenho exato no violão (grave para agudo). */
export type Step = string | { label: string; frets: string };
export type Example = { steps: Step[]; hear: string; sharp?: boolean; on?: "piano" | "guitar"; led?: boolean };
export type Lesson = {
  id: string; title: string; blocks: (string | { table: string[][] })[]; formula: string;
  examples: Example[]; check: { q: string; a: string }; sources: string[][];
};

export const LESSONS: Lesson[] = [
  {
    "id": "notas-e-semitom",
    "title": "Notas e semitom",
    "blocks": [
      "Você já conhece Dó, Ré, Mi, Fá, Sol, Lá, Si. Em cifras, elas viram letras: C, D, E, F, G, A, B. C é Dó, A é Lá.",
      "O menor passo usado aqui é o **semitom**: de uma tecla do piano para a tecla vizinha (branca ou preta), ou de uma casa do violão para a seguinte. Dois semitons formam um **tom**.",
      "O sinal ♯ (sustenido) sobe a nota um semitom. O sinal ♭ (bemol) desce um semitom. Entre Mi e Fá, e entre Si e Dó, já existe só um semitom.",
      "C♯ e D♭ têm o mesmo som com nomes diferentes. Isso se chama **enarmonia**. Nestas lições os desenhos usam o nome que aparece no texto; no resto do app o padrão é sustenido, e dá para trocar em Ajustes.",
      "Ao todo são 12 sons. Depois deles, os nomes recomeçam, mais agudos. A distância de um Dó ao próximo Dó, 12 semitons, é a **oitava**."
    ],
    "examples": [
      {
        "steps": [
          {
            "label": "C",
            "frets": "x3xxxx"
          },
          {
            "label": "C♯",
            "frets": "x4xxxx"
          },
          {
            "label": "C",
            "frets": "x3xxxx"
          }
        ],
        "sharp": true,
        "hear": "Uma nota só. A segunda está um semitom acima: o menor passo."
      },
      {
        "steps": [
          {
            "label": "C",
            "frets": "x3xxxx"
          },
          {
            "label": "D",
            "frets": "x5xxxx"
          },
          {
            "label": "C",
            "frets": "x3xxxx"
          }
        ],
        "hear": "Agora o passo é de um tom, ou dois semitons."
      }
    ],
    "formula": "1 semitom = 1; 1 tom = 2; 1 oitava = 12.",
    "check": {
      "q": "quantos semitons há de E até G?",
      "a": "3 (E, F, F♯, G)."
    },
    "sources": [
      [
        "Open Music Theory 1.05",
        "https://human.libretexts.org/Bookshelves/Music/Music_Theory/Open_Music_Theory_2e_(Gotham_et_al.)/01%3A_Fundamentals/1.05%3A_Half_Steps_Whole_Steps_and_Accidentals"
      ]
    ]
  },
  {
    "id": "intervalo",
    "title": "Intervalo: a distância entre duas notas",
    "blocks": [
      "**Intervalo** é a distância entre duas notas. Ele tem um nome em duas partes.",
      "A primeira parte é um número: conte as letras, incluindo a de partida. De C a E são três letras (C, D, E): uma **terça**. De C a G são cinco: uma **quinta**.",
      "A segunda parte diz o tamanho exato em semitons. Estes são os que você vai usar:",
      {
        "table": [
          [
            "Intervalo",
            "Semitons",
            "A partir de C"
          ],
          [
            "segunda maior",
            "2",
            "D"
          ],
          [
            "terça menor",
            "3",
            "E♭"
          ],
          [
            "terça maior",
            "4",
            "E"
          ],
          [
            "quarta justa",
            "5",
            "F"
          ],
          [
            "quinta diminuta",
            "6",
            "G♭"
          ],
          [
            "quinta justa",
            "7",
            "G"
          ],
          [
            "quinta aumentada",
            "8",
            "G♯"
          ],
          [
            "sexta maior",
            "9",
            "A"
          ],
          [
            "sétima menor",
            "10",
            "B♭"
          ],
          [
            "sétima maior",
            "11",
            "B"
          ],
          [
            "nona maior",
            "14",
            "D, uma oitava acima"
          ]
        ]
      },
      "O intervalo “maior” tem um semitom a mais que o “menor”. “Diminuta” encolhe um intervalo em um semitom; “aumentada” estica em um semitom. “Justa” é o nome usado para quartas, quintas e oitavas sem alteração.",
      "O intervalo de 6 semitons também é chamado de **trítono**."
    ],
    "examples": [
      {
        "steps": [
          {
            "label": "C–E",
            "frets": "x32xxx"
          },
          {
            "label": "C–E♭",
            "frets": "x31xxx"
          },
          {
            "label": "C–E",
            "frets": "x32xxx"
          }
        ],
        "hear": "Duas notas de cada vez. A de cima desce um semitom: de C a E são 4 semitons (terça maior); de C a E♭, 3 (terça menor)."
      }
    ],
    "formula": "ver tabela.",
    "check": {
      "q": "que intervalo vai de C a A?",
      "a": "Sexta maior, 9 semitons."
    },
    "sources": [
      [
        "Open Music Theory 1.15",
        "https://human.libretexts.org/Bookshelves/Music/Music_Theory/Open_Music_Theory_2e_(Gotham_et_al.)/01%3A_Fundamentals/1.15%3A_Intervals"
      ],
      [
        "Wikipedia: Interval (music)",
        "https://en.wikipedia.org/wiki/Interval_(music)"
      ]
    ]
  },
  {
    "id": "acorde-e-cifra",
    "title": "Acorde e cifra",
    "blocks": [
      "**Acorde** é um grupo de três ou mais notas diferentes ouvidas como um conjunto. Podem soar juntas ou uma de cada vez (isso é um **arpejo**).",
      "A nota que dá nome ao acorde é a **fundamental**. As outras são descritas pelo intervalo a partir dela.",
      "**Cifra** é a escrita curta do acorde. Primeiro vem a letra da fundamental (com ♯ ou ♭, se houver). Depois vem o que diz o tipo: nada, m, 7, sus4 e assim por diante.",
      "Uma letra sozinha é um acorde maior: C. Com m minúsculo, menor: Cm. Os próximos passos explicam cada sinal.",
      "A cifra diz quais notas tocar, mas não em que altura nem em que ordem. Isso é escolha de quem toca: nos exemplos, algumas notas aparecem repetidas e, no violão, às vezes a quinta fica de fora (lição 13). A grafia também varia entre livros e sites."
    ],
    "examples": [
      {
        "steps": [
          "C",
          "F",
          "G",
          "C"
        ],
        "hear": "Três acordes maiores com fundamentais diferentes: C, F e G. O tipo de som se mantém; o que muda é onde ele começa."
      }
    ],
    "formula": "maior (C) 0, 4, 7.",
    "check": {
      "q": "em F♯m, qual é a fundamental?",
      "a": "F♯."
    },
    "sources": [
      [
        "Wikipedia: Acorde",
        "https://pt.wikipedia.org/wiki/Acorde"
      ],
      [
        "Wikipedia: Cifra (música)",
        "https://pt.wikipedia.org/wiki/Cifra_(música)"
      ],
      [
        "Open Music Theory 6.02",
        "https://human.libretexts.org/Bookshelves/Music/Music_Theory/Open_Music_Theory_2e_(Gotham_et_al.)/06%3A_Jazz/6.02%3A_Chord_Symbols"
      ]
    ]
  },
  {
    "id": "maior-e-menor",
    "title": "Tríades maior e menor",
    "blocks": [
      "**Tríade** é um acorde de três notas: fundamental, **terça** e **quinta** (os nomes dos intervalos a partir da fundamental).",
      "Maior: terça maior e quinta justa. C = C, E, G.",
      "Menor: terça menor e quinta justa. Cm = C, E♭, G.",
      "A diferença é um semitom, só na terça. É comum ouvir o maior como mais aberto ou claro e o menor como mais sombrio. Compare e julgue pelo seu ouvido."
    ],
    "examples": [
      {
        "steps": [
          "C",
          "Cm",
          "C"
        ],
        "hear": "A mudança de cor no meio."
      },
      {
        "steps": [
          "Am",
          "A",
          "Am"
        ],
        "hear": "O caminho inverso. Am = A, C, E; A = A, C♯, E.",
        "sharp": true
      }
    ],
    "formula": "maior (C) 0, 4, 7. menor (Cm) 0, 3, 7.",
    "check": {
      "q": "quais são as notas de Dm?",
      "a": "D, F, A."
    },
    "sources": [
      [
        "Open Music Theory 1.16",
        "https://human.libretexts.org/Bookshelves/Music/Music_Theory/Open_Music_Theory_2e_(Gotham_et_al.)/01%3A_Fundamentals/1.16%3A_Triads"
      ],
      [
        "Open Music Theory 6.02",
        "https://human.libretexts.org/Bookshelves/Music/Music_Theory/Open_Music_Theory_2e_(Gotham_et_al.)/06%3A_Jazz/6.02%3A_Chord_Symbols"
      ]
    ]
  },
  {
    "id": "diminuta-e-aumentada",
    "title": "Tríades diminuta e aumentada",
    "blocks": [
      "Agora a quinta muda.",
      "**Diminuta**: terça menor e quinta diminuta. Cdim (ou C°) = C, E♭, G♭. Soa apertada e instável.",
      "**Aumentada**: terça maior e quinta aumentada. Caug (ou C+) = C, E, G♯. Soa esticada, sem lugar de descanso claro.",
      "A aumentada divide a oitava em três partes iguais de 4 semitons. Por isso Caug e Eaug com C na nota mais grave usam os mesmos sons."
    ],
    "examples": [
      {
        "steps": [
          "C",
          "Cdim",
          "C"
        ],
        "hear": "Terça e quinta descem um semitom e voltam."
      },
      {
        "steps": [
          "C",
          "Caug",
          "F"
        ],
        "hear": "G sobe para G♯ e segue para A, que está em F.",
        "sharp": true
      },
      {
        "steps": [
          "Bdim",
          "C"
        ],
        "hear": "A tensão do diminuto (B, D, F) se acomodando em C."
      }
    ],
    "formula": "dim (Cdim) 0, 3, 6. aug (Caug) 0, 4, 8.",
    "check": {
      "q": "o que muda de Cm para Cdim?",
      "a": "A quinta desce um semitom (G para G♭)."
    },
    "sources": [
      [
        "Open Music Theory 1.16",
        "https://human.libretexts.org/Bookshelves/Music/Music_Theory/Open_Music_Theory_2e_(Gotham_et_al.)/01%3A_Fundamentals/1.16%3A_Triads"
      ],
      [
        "Wikipedia: Augmented triad",
        "https://en.wikipedia.org/wiki/Augmented_triad"
      ]
    ]
  },
  {
    "id": "sus",
    "title": "sus2 e sus4: sem terça",
    "blocks": [
      "**sus** vem de \"suspenso\". A terça sai e outra nota entra no lugar.",
      "**sus4**: quarta justa no lugar da terça. Csus4 (ou Csus) = C, F, G.",
      "**sus2**: segunda maior no lugar da terça. Csus2 = C, D, G.",
      "Sem terça, o acorde não é maior nem menor. Muitas vezes a nota suspensa se move para a terça (isso se chama **resolver**: a tensão se desfaz). Na música popular, também é comum o sus ficar sem resolver."
    ],
    "examples": [
      {
        "steps": [
          "Csus4",
          "C"
        ],
        "hear": "F desce para E."
      },
      {
        "steps": [
          "Dsus2",
          "D",
          "Dsus4",
          "D"
        ],
        "hear": "Uma nota passeia em volta da terça: E, F♯, G, F♯.",
        "sharp": true
      }
    ],
    "formula": "sus2 (Csus2) 0, 2, 7. sus4 (Csus4) 0, 5, 7.",
    "check": {
      "q": "quais são as notas de Asus4?",
      "a": "A, D, E."
    },
    "sources": [
      [
        "Open Music Theory 6.02",
        "https://human.libretexts.org/Bookshelves/Music/Music_Theory/Open_Music_Theory_2e_(Gotham_et_al.)/06%3A_Jazz/6.02%3A_Chord_Symbols"
      ],
      [
        "Wikipedia: Suspended chord",
        "https://en.wikipedia.org/wiki/Suspended_chord"
      ]
    ]
  },
  {
    "id": "setimas",
    "title": "Sétimas: 7, maj7 e m7",
    "blocks": [
      "Junte à tríade uma quarta nota, a **sétima**. O resultado é um acorde de sétima.",
      "**7** (chamado **dominante**): tríade maior e sétima menor. C7 = C, E, G, B♭. Costuma pedir continuação.",
      "**maj7** (no Brasil também **7M**): tríade maior e sétima maior. Cmaj7 = C, E, G, B. Soa suave e pode ser ponto de chegada.",
      "**m7**: tríade menor e sétima menor. Cm7 = C, E♭, G, B♭.",
      "Atenção: o número 7 sozinho é sempre a sétima **menor**. A maior precisa ser escrita (maj7 ou 7M)."
    ],
    "examples": [
      {
        "steps": [
          "C",
          "Cmaj7",
          "C7",
          "F"
        ],
        "hear": "A nota acrescentada desce, B, depois B♭, e o C7 leva ao F."
      },
      {
        "steps": [
          "G7",
          "C"
        ],
        "hear": "Tensão e chegada."
      },
      {
        "steps": [
          "Dm",
          "Dm7"
        ],
        "hear": "O menor ganha uma quarta nota, C."
      }
    ],
    "formula": "dom7 (C7) 0, 4, 7, 10. maj7 (Cmaj7) 0, 4, 7, 11. min7 (Cm7) 0, 3, 7, 10.",
    "check": {
      "q": "quais são as notas de G7?",
      "a": "G, B, D, F."
    },
    "sources": [
      [
        "Open Music Theory 1.17",
        "https://human.libretexts.org/Bookshelves/Music/Music_Theory/Open_Music_Theory_2e_(Gotham_et_al.)/01%3A_Fundamentals/1.17%3A_Seventh_Chords"
      ],
      [
        "Open Music Theory 6.02",
        "https://human.libretexts.org/Bookshelves/Music/Music_Theory/Open_Music_Theory_2e_(Gotham_et_al.)/06%3A_Jazz/6.02%3A_Chord_Symbols"
      ],
      [
        "Wikipedia: Cifra (música)",
        "https://pt.wikipedia.org/wiki/Cifra_(música)"
      ]
    ]
  },
  {
    "id": "outras-setimas",
    "title": "m7♭5, dim7 e m(maj7)",
    "blocks": [
      "**m7♭5** (ou ø, \"meio diminuto\"): tríade diminuta e sétima menor. Cm7♭5 = C, E♭, G♭, B♭.",
      "**dim7** (ou °7): tríade diminuta e sétima diminuta. Cdim7 = C, E♭, G♭, B𝄫. O sinal 𝄫 (dobrado bemol) desce dois semitons: B𝄫 soa como A. É a sétima diminuta, 9 semitons acima de C.",
      "O dim7 é feito de passos iguais de 3 semitons. Por isso Cdim7 e Adim7 com C na nota mais grave têm exatamente os mesmos sons.",
      "**m(maj7)**: tríade menor e sétima maior. Cm(maj7) = C, E♭, G, B. Mistura o escuro do menor com o atrito da sétima maior."
    ],
    "examples": [
      {
        "steps": [
          {
            "label": "Cm7",
            "frets": "x3534x"
          },
          {
            "label": "Cm7♭5",
            "frets": "x3434x"
          },
          {
            "label": "Cdim7",
            "frets": "x3424x"
          }
        ],
        "hear": "Primeiro desce a quinta, depois a sétima, um semitom cada."
      },
      {
        "steps": [
          "Cdim7",
          "Adim7/C"
        ],
        "hear": "Dois nomes, os mesmos sons. (A barra em /C indica que C é a nota mais grave.)"
      },
      {
        "steps": [
          "Bm7b5",
          "E7",
          "Am"
        ],
        "hear": "Uma sequência muito usada para chegar a um acorde menor.",
        "sharp": true
      }
    ],
    "formula": "m7b5 (Cm7b5) 0, 3, 6, 10. dim7 (Cdim7) 0, 3, 6, 9. mMaj7 (CmMaj7) 0, 3, 7, 11.",
    "check": {
      "q": "o que separa Cm7♭5 de Cdim7?",
      "a": "A sétima: B♭ no primeiro, B𝄫 (um semitom abaixo) no segundo."
    },
    "sources": [
      [
        "Open Music Theory 1.17",
        "https://human.libretexts.org/Bookshelves/Music/Music_Theory/Open_Music_Theory_2e_(Gotham_et_al.)/01%3A_Fundamentals/1.17%3A_Seventh_Chords"
      ],
      [
        "Wikipedia: Diminished seventh chord",
        "https://en.wikipedia.org/wiki/Diminished_seventh_chord"
      ],
      [
        "Wikipedia: Minor major seventh chord",
        "https://en.wikipedia.org/wiki/Minor_major_seventh_chord"
      ]
    ]
  },
  {
    "id": "sextas",
    "title": "6 e m6",
    "blocks": [
      "Aqui a quarta nota é a **sexta maior**.",
      "**6**: tríade maior e sexta maior. C6 = C, E, G, A.",
      "**m6**: tríade menor e a mesma sexta maior. Cm6 = C, E♭, G, A.",
      "C6 tem as mesmas notas de Am7 (A, C, E, G). Quem decide o nome é o contexto, em especial a nota mais grave."
    ],
    "examples": [
      {
        "steps": [
          "C",
          "C6",
          "Cmaj7",
          "C6"
        ],
        "hear": "A sexta como um final macio, e a sétima maior um pouco mais tensa."
      },
      {
        "steps": [
          {
            "label": "C6",
            "frets": "x35555"
          },
          {
            "label": "Am7/C",
            "frets": "x35555"
          },
          "Am7"
        ],
        "hear": "Os dois primeiros têm os mesmos sons; no terceiro, o A vai para o grave e o centro muda. (A barra é explicada a fundo na lição 11.)"
      },
      {
        "steps": [
          "F",
          "Fm6",
          "C"
        ],
        "hear": "A desce para A♭ e depois chega em G."
      },
      {
        "steps": [
          "Am",
          "AmMaj7",
          "Am7",
          "Am6"
        ],
        "hear": "Sobre o Am, entra uma nota que vai descendo: G♯, G, F♯. (No violão, o F♯ aparece uma oitava acima, na corda mais aguda.)",
        "sharp": true
      }
    ],
    "formula": "6 (C6) 0, 4, 7, 9. m6 (Cm6) 0, 3, 7, 9.",
    "check": {
      "q": "quais são as notas de G6?",
      "a": "G, B, D, E."
    },
    "sources": [
      [
        "Wikipedia: Sixth chord",
        "https://en.wikipedia.org/wiki/Sixth_chord"
      ],
      [
        "Open Music Theory 6.02",
        "https://human.libretexts.org/Bookshelves/Music/Music_Theory/Open_Music_Theory_2e_(Gotham_et_al.)/06%3A_Jazz/6.02%3A_Chord_Symbols"
      ]
    ]
  },
  {
    "id": "nonas",
    "title": "add9, 9, m9 e maj9",
    "blocks": [
      "A **nona** é a mesma letra da segunda, contada uma oitava acima. Em C, é D.",
      "**add9** (\"com nona acrescentada\"): tríade maior e nona, **sem** sétima. Cadd9 = C, E, G, D.",
      "Quando aparece só o 9, a sétima vem junto, mesmo sem estar escrita:",
      "**9**: C7 e nona. C9 = C, E, G, B♭, D.",
      "**m9**: Cm7 e nona. Cm9 = C, E♭, G, B♭, D.",
      "**maj9**: Cmaj7 e nona. Cmaj9 = C, E, G, B, D.",
      "Compare com sus2: no sus2 não há terça; no add9 ela continua lá. Nos desenhos, a nona pode aparecer mais grave, perto das outras notas; o acorde continua o mesmo."
    ],
    "examples": [
      {
        "steps": [
          "Csus2",
          "Cadd9",
          "C"
        ],
        "hear": "A terça aparece no segundo; no terceiro a nona sai."
      },
      {
        "steps": [
          "C7",
          "C9",
          "F"
        ],
        "hear": "O mesmo pedido de continuação, com mais cor."
      },
      {
        "steps": [
          "Cmaj9",
          "Cm9"
        ],
        "hear": "Terça e sétima descem um semitom."
      },
      {
        "steps": [
          "Dm9",
          "G9",
          "Cmaj9"
        ],
        "hear": "Três acordes com nona em sequência."
      }
    ],
    "formula": "add9 (Cadd9) 0, 4, 7, 14. 9 (C9) 0, 4, 7, 10, 14. m9 (Cm9) 0, 3, 7, 10, 14. maj9 (Cmaj9) 0, 4, 7, 11, 14.",
    "check": {
      "q": "Cadd9 tem B♭?",
      "a": "Não. \"add\" acrescenta só a nota indicada."
    },
    "sources": [
      [
        "Wikipedia: Ninth chord",
        "https://en.wikipedia.org/wiki/Ninth_chord"
      ],
      [
        "Open Music Theory 6.02",
        "https://human.libretexts.org/Bookshelves/Music/Music_Theory/Open_Music_Theory_2e_(Gotham_et_al.)/06%3A_Jazz/6.02%3A_Chord_Symbols"
      ]
    ]
  },
  {
    "id": "inversoes-e-baixo",
    "title": "Inversões e baixo",
    "blocks": [
      "O **baixo** é a nota mais grave que está soando. Ele não precisa ser a fundamental.",
      "Quando outra nota do acorde vai para o baixo, temos uma **inversão**. C com E no baixo é a primeira inversão; com G, a segunda. Em acordes com sétima existe a terceira: a sétima no baixo.",
      "Na cifra, o baixo vem depois da barra: **C/E** é \"acorde de C com E no baixo\". O baixo também pode ser uma nota de fora do acorde, como em C/D.",
      "Só o baixo define a inversão. Reordenar ou repetir as outras notas não muda isso."
    ],
    "examples": [
      {
        "steps": [
          "C",
          "C/E",
          "C/G"
        ],
        "hear": "O mesmo acorde, apoiado em três notas diferentes."
      },
      {
        "steps": [
          "G/B",
          "Am",
          "Am/G",
          "F"
        ],
        "hear": "O nome do baixo desce em escada: B, A, G, F. (No violão, este F soa uma oitava acima.)"
      },
      {
        "steps": [
          "C7/Bb",
          "F/A"
        ],
        "hear": "A sétima no baixo desce um semitom."
      }
    ],
    "formula": "C/E: baixo 4; acorde 0, 4, 7. C/G: baixo 7; acorde 0, 4, 7.",
    "check": {
      "q": "que cifra é um acorde de D maior com F♯ no baixo, e que inversão é?",
      "a": "D/F♯, primeira inversão."
    },
    "sources": [
      [
        "Open Music Theory 1.18",
        "https://human.libretexts.org/Bookshelves/Music/Music_Theory/Open_Music_Theory_2e_(Gotham_et_al.)/01%3A_Fundamentals/1.18%3A_Inversion_and_Figured_Bass"
      ],
      [
        "Open Music Theory 6.02",
        "https://human.libretexts.org/Bookshelves/Music/Music_Theory/Open_Music_Theory_2e_(Gotham_et_al.)/06%3A_Jazz/6.02%3A_Chord_Symbols"
      ]
    ]
  },
  {
    "id": "no-piano",
    "title": "No piano",
    "blocks": [
      "Comece pela **posição fundamental**: a fundamental embaixo e as outras notas acima, em ordem. Em C: C, E, G.",
      "Você pode subir as notas de baixo uma oitava (E, G, C ou G, C, E), repetir notas ou espalhá-las entre as duas mãos. Continua sendo C. O nome com barra só muda conforme a nota mais grave.",
      "Um arranjo comum: a mão esquerda toca o baixo, a direita toca as outras notas. Ao trocar de acorde, escolha a posição da mão direita que se mova menos.",
      "Em acordes grandes, a quinta justa é a primeira candidata a sair. C9 sem a quinta: C, E, B♭, D."
    ],
    "examples": [
      {
        "steps": [
          "C",
          "F/C",
          "G/B",
          "C"
        ],
        "hear": "As notas se movem pouco de um acorde ao outro.",
        "on": "piano",
        "led": true
      }
    ],
    "formula": "C9 sem a quinta: 0, 4, 10, 14.",
    "check": {
      "q": "tocar G, C, E (com G no grave) é qual cifra?",
      "a": "C/G."
    },
    "sources": [
      [
        "Open Music Theory 1.18",
        "https://human.libretexts.org/Bookshelves/Music/Music_Theory/Open_Music_Theory_2e_(Gotham_et_al.)/01%3A_Fundamentals/1.18%3A_Inversion_and_Figured_Bass"
      ],
      [
        "Wikipedia: Ninth chord",
        "https://en.wikipedia.org/wiki/Ninth_chord"
      ]
    ]
  },
  {
    "id": "no-violao",
    "title": "No violão",
    "blocks": [
      "As cordas, da mais grave para a mais aguda, na afinação padrão: E, A, D, G, B, E. Nos códigos abaixo, cada posição é uma corda nessa ordem: 0 = corda solta, x = não tocar, número = casa. No desenho, ○ é corda solta e × é corda que não se toca.",
      "Como são seis cordas e os acordes têm de três a cinco notas, é normal repetir notas.",
      "**Acordes abertos** usam cordas soltas perto do começo do braço:",
      "C = x32010 · A = x02220 · Am = x02210 · E = 022100 · D = xx0232 · G = 320003",
      "**Pestana** é um dedo apertando várias cordas na mesma casa. Ela faz o papel da pestana do instrumento (a peça no começo do braço), então um desenho aberto pode andar pelo braço. O desenho de E uma casa acima vira F: 133211. O desenho de Am duas casas acima vira Bm: x24432.",
      "**Omitir notas**: quando faltam dedos ou cordas, a quinta justa costuma sair primeiro. C7 = x32310 tem C, E, B♭, C, E, sem o G. A terça (maior ou menor) e a sétima dizem que acorde é; nos acordes diminutos, aumentados e m7♭5, a quinta diminuta ou aumentada também é essencial.",
      "**Baixo**: a corda mais grave que soa define a inversão. C/E = 032010. C/G = 332010.",
      "Pequenas trocas: Asus2 = x02200 · Asus4 = x02230 · Cadd9 = x32030."
    ],
    "examples": [
      {
        "steps": [
          {
            "label": "C",
            "frets": "x32010"
          },
          {
            "label": "A",
            "frets": "x02220"
          },
          {
            "label": "Am",
            "frets": "x02210"
          },
          {
            "label": "E",
            "frets": "022100"
          },
          {
            "label": "D",
            "frets": "xx0232"
          },
          {
            "label": "G",
            "frets": "320003"
          }
        ],
        "on": "guitar",
        "sharp": true,
        "hear": "Os acordes abertos, um por um."
      },
      {
        "steps": [
          {
            "label": "E",
            "frets": "022100"
          },
          {
            "label": "F",
            "frets": "133211"
          }
        ],
        "on": "guitar",
        "sharp": true,
        "hear": "O segundo é o primeiro um semitom acima, com pestana."
      },
      {
        "steps": [
          {
            "label": "Am",
            "frets": "x02210"
          },
          {
            "label": "Bm",
            "frets": "x24432"
          }
        ],
        "on": "guitar",
        "sharp": true,
        "hear": "O desenho de Am, duas casas acima."
      },
      {
        "steps": [
          {
            "label": "C",
            "frets": "x32010"
          },
          {
            "label": "C7",
            "frets": "x32310"
          },
          {
            "label": "F",
            "frets": "133211"
          }
        ],
        "on": "guitar",
        "hear": "O C7, sem a quinta, conduzindo ao F."
      },
      {
        "steps": [
          {
            "label": "C",
            "frets": "x32010"
          },
          {
            "label": "C/E",
            "frets": "032010"
          },
          {
            "label": "C/G",
            "frets": "332010"
          }
        ],
        "on": "guitar",
        "hear": "O mesmo acorde com três baixos."
      }
    ],
    "formula": "C7 sem a quinta: 0, 4, 10.",
    "check": {
      "q": "no desenho x32310, qual nota do C7 ficou de fora?",
      "a": "G, a quinta."
    },
    "sources": [
      [
        "Wikipedia: Guitar chord",
        "https://en.wikipedia.org/wiki/Guitar_chord"
      ],
      [
        "Wikipedia: Barre chord",
        "https://en.wikipedia.org/wiki/Barre_chord"
      ],
      [
        "Guitar World: omitir a quinta",
        "https://www.guitarworld.com/lessons/omitting-5th-in-chords"
      ]
    ]
  },
  {
    "id": "campo-harmonico",
    "title": "Campo harmônico: os acordes de um tom",
    "blocks": [
      "Uma **escala** é uma fila de notas em ordem. A **escala maior** segue sempre os passos tom, tom, semitom, tom, tom, tom, semitom. Começando em C: C, D, E, F, G, A, B, C.",
      "Quando uma música tem uma nota e uma escala como referência, dizemos que está num **tom**, por exemplo C maior. (Aqui \"tom\" é outra coisa que o tom de 2 semitons.)",
      "Monte uma tríade sobre cada nota da escala, pulando uma nota sim, uma não, sem sair dela. O conjunto é o **campo harmônico**.",
      {
        "table": [
          [
            "Grau",
            "I",
            "ii",
            "iii",
            "IV",
            "V",
            "vi",
            "vii°"
          ],
          [
            "Tríade",
            "C",
            "Dm",
            "Em",
            "F",
            "G",
            "Am",
            "Bdim"
          ],
          [
            "Com sétima",
            "Cmaj7",
            "Dm7",
            "Em7",
            "Fmaj7",
            "G7",
            "Am7",
            "Bm7♭5"
          ]
        ]
      },
      "**Grau** é a posição na escala, em algarismos romanos: maiúsculo para maior, minúsculo para menor, ° para diminuto. O padrão se repete em todo tom maior.",
      "Próximo passo: que papel cada grau cumpre e como os acordes se movem."
    ],
    "examples": [
      {
        "steps": [
          "C",
          "Dm",
          "Em",
          "F",
          "G",
          "Am",
          "Bdim",
          "C"
        ],
        "hear": "A escada de acordes subindo; o penúltimo é o mais instável."
      },
      {
        "steps": [
          "Cmaj7",
          "Dm7",
          "Em7",
          "Fmaj7",
          "G7",
          "Am7",
          "Bm7b5",
          "Cmaj7"
        ],
        "hear": "A mesma escada com sétimas. Só o V é um acorde \"7\"."
      },
      {
        "steps": [
          "C",
          "F",
          "G7",
          "C"
        ],
        "hear": "Partir do C (o ponto de repouso deste tom), criar tensão no G7 e voltar."
      }
    ],
    "formula": "escala maior 0, 2, 4, 5, 7, 9, 11, 12.",
    "check": {
      "q": "sem olhar a tabela: em C maior, que acorde é o vi e por que é menor?",
      "a": "Am (A, C, E): de A a C são 3 semitons, uma terça menor."
    },
    "sources": [
      [
        "Open Music Theory 1.12",
        "https://human.libretexts.org/Bookshelves/Music/Music_Theory/Open_Music_Theory_2e_(Gotham_et_al.)/01%3A_Fundamentals/1.12%3A_Major_Scales_Scale_Degrees_and_Key_Signatures"
      ],
      [
        "Open Music Theory 1.19",
        "https://human.libretexts.org/Bookshelves/Music/Music_Theory/Open_Music_Theory_2e_(Gotham_et_al.)/01%3A_Fundamentals/1.19%3A_Roman_Numerals_and_SATB_Chord_Construction"
      ]
    ]
  }
];

export const GLOSSARY: string[][] = [
  [
    "Semitom",
    "menor passo usado aqui; tecla ou casa vizinha."
  ],
  [
    "Tom",
    "(1) dois semitons; (2) a nota e a escala de referência de uma música."
  ],
  [
    "Sustenido (♯) / bemol (♭)",
    "sobe / desce um semitom."
  ],
  [
    "Enarmonia",
    "mesmo som, nomes diferentes."
  ],
  [
    "Oitava",
    "12 semitons; o nome da nota se repete."
  ],
  [
    "Intervalo",
    "distância entre duas notas."
  ],
  [
    "Trítono",
    "intervalo de 6 semitons."
  ],
  [
    "Acorde",
    "três ou mais notas diferentes ouvidas como conjunto."
  ],
  [
    "Arpejo",
    "notas do acorde uma de cada vez."
  ],
  [
    "Fundamental",
    "nota que dá nome ao acorde."
  ],
  [
    "Cifra",
    "escrita curta do acorde."
  ],
  [
    "Tríade",
    "acorde de fundamental, terça e quinta."
  ],
  [
    "sus",
    "acorde com segunda ou quarta no lugar da terça."
  ],
  [
    "Resolver",
    "passar de uma tensão a um som mais estável."
  ],
  [
    "Sétima / sexta / nona",
    "notas acrescentadas, nomeadas pelo intervalo."
  ],
  [
    "Dominante (acorde 7)",
    "tríade maior com sétima menor."
  ],
  [
    "Baixo",
    "nota mais grave que soa."
  ],
  [
    "Inversão",
    "acorde com a terça, quinta ou sétima no baixo."
  ],
  [
    "Pestana",
    "um dedo apertando várias cordas."
  ],
  [
    "Escala maior",
    "notas em passos T, T, S, T, T, T, S."
  ],
  [
    "Campo harmônico",
    "acordes montados com as notas de uma escala."
  ],
  [
    "Grau",
    "posição na escala, em algarismo romano."
  ],
  [
    "Função",
    "o papel de um acorde dentro de um tom."
  ],
  [
    "Tônica / subdominante / dominante",
    "funções de repouso, de afastamento e de tensão; em C maior, C, F e G."
  ],
  [
    "Cadência",
    "sequência de acordes que encerra uma frase."
  ],
  [
    "Modulação",
    "mudança de tom."
  ]
];
