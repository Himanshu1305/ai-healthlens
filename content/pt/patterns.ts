/**
 * content/pt/patterns.ts — NIGHT5 Task 18 — Portuguese pattern pages, written natively
 * (not translated). Same slugs as the English pattern pages (hreflang counterparts).
 * T2 holds: no diagnosis, prediction or medicine.
 */
import type { LangPatternPage } from "@/content/i18n/pattern-types";

export const PT_PATTERN_PAGES: LangPatternPage[] = [
  {
    slug: "low-hemoglobin-low-mcv",
    h1: "Hemoglobina baixa e VCM baixo: o que isso significa",
    metaDescription: "Hemoglobina baixa com VCM baixo aponta para hemácias menores que o habitual. Entenda o que esse padrão mostra e o que costuma estar por trás dele.",
    comfortNote: "Ver dois valores do hemograma sinalizados pode assustar. Esse é um dos padrões mais comuns nos exames de sangue e, com frequência, tem causas simples e que podem ser resolvidas.",
    whyTogether: "o médico lê a contagem sanguínea junto com o tamanho das hemácias para enxergar o formato do resultado",
    commonCauses: [
      { cause: "Ferro dos alimentos sendo absorvido menos do que o habitual", sourceBody: "BSH" },
      { cause: "Necessidade maior de ferro durante a gravidez ou fases de crescimento", sourceBody: "WHO" },
      { cause: "Menor consumo de ferro na alimentação do dia a dia", sourceBody: "ICMR-NIN" },
    ],
    cannotDetermine: "Essa combinação descreve o formato do resultado, não a sua causa. Sozinha, ela não explica por que as hemácias estão menores, o que depende das reservas de ferro, da alimentação, de perdas de sangue e do seu histórico.",
    faqs: [
      { q: "Hemoglobina baixa com VCM baixo é sempre falta de ferro?", a: "Não necessariamente. As reservas de ferro insuficientes são uma causa comum desse padrão [BSH], mas ele apenas mostra hemácias menores e em menor número, sem confirmar a causa. Só o seu médico, com outros exames, pode dizer o que está por trás." },
      { q: "A alimentação pode influenciar esse resultado?", a: "Sim. Um consumo menor de ferro no dia a dia pode contribuir para esse padrão [ICMR-NIN], e a necessidade de ferro também aumenta em fases como a gravidez [WHO]. Converse com o médico antes de mudar a dieta ou iniciar suplementos." },
      { q: "Preciso me preocupar ao ver esses dois valores marcados?", a: "É natural se preocupar, mas esse é um dos achados mais frequentes nos hemogramas e costuma ter causas simples de investigar. Leve o exame ao seu médico para a avaliação completa." },
      { q: "O que o médico costuma pedir a seguir?", a: "Em geral, o médico avalia as reservas de ferro do corpo e considera seu histórico e alimentação antes de definir qualquer conduta. O padrão em si não indica o próximo passo isoladamente." },
    ],
    lastReviewed: "2026-09-14",
  },
  {
    slug: "low-hemoglobin-high-mcv",
    h1: "Hemoglobina baixa e VCM alto: o que isso significa",
    metaDescription: "Hemoglobina baixa com VCM alto indica hemácias maiores que o habitual em menor número. Veja o que esse padrão mostra e o que pode estar por trás.",
    comfortNote: "Ver dois valores do hemograma sinalizados pode deixar qualquer um inquieto. Esse é um padrão comum nos exames de sangue e costuma orientar o médico para um pequeno conjunto de verificações simples.",
    whyTogether: "hemácias maiores em menor número orientam o médico a considerar um conjunto específico de exames",
    commonCauses: [
      { cause: "Vitamina B12 ou ácido fólico abaixo do que o corpo precisa", sourceBody: "BSH" },
      { cause: "Menor consumo de vitamina B12 na dieta, comum em alimentação predominantemente vegetal", sourceBody: "ICMR-NIN" },
      { cause: "Uma mudança recente na alimentação ou na forma como os nutrientes são absorvidos", sourceBody: "WHO" },
    ],
    cannotDetermine: "Hemácias maiores com contagem baixa descrevem o resultado, não a causa. Sozinho, esse padrão não diz se há relação com B12, ácido fólico ou outro fator — isso exige exames adicionais.",
    faqs: [
      { q: "VCM alto sempre significa falta de B12?", a: "Não. A vitamina B12 ou o ácido fólico abaixo do necessário são causas comuns desse padrão [BSH], mas ele mostra apenas hemácias maiores, sem confirmar o motivo. Exames complementares são necessários." },
      { q: "A alimentação vegetariana ou vegana pode influenciar?", a: "Pode. Uma dieta predominantemente vegetal costuma ter menos vitamina B12 [ICMR-NIN], e mudanças recentes na alimentação ou na absorção de nutrientes também podem contribuir [WHO]. Fale com o médico antes de iniciar qualquer suplemento." },
      { q: "Devo me preocupar com esses valores marcados?", a: "É compreensível se preocupar, mas esse é um padrão comum nos hemogramas e geralmente leva o médico a poucas verificações diretas. Leve o resultado para avaliação." },
      { q: "O que costuma vir a seguir?", a: "O médico normalmente solicita exames para entender o que está por trás do padrão, considerando sua alimentação e histórico. O padrão sozinho não define a conduta." },
    ],
    lastReviewed: "2026-09-14",
  },
  {
    slug: "high-tsh-normal-ft4",
    h1: "TSH alto e FT4 normal: o que isso significa",
    metaDescription: "TSH acima da faixa com FT4 normal é um achado comum, muitas vezes descoberto por acaso. Entenda o que esse padrão da tireoide mostra.",
    comfortNote: "Um TSH acima da faixa do laboratório com T4 normal é um achado comum. Muitas pessoas com esse padrão se sentem completamente bem, e ele costuma ser descoberto por acaso em exames de rotina.",
    whyTogether: "o médico lê o sinal da tireoide (TSH) junto com o hormônio da tireoide (FT4)",
    commonCauses: [
      { cause: "A tireoide trabalhando um pouco mais que o habitual, sem queda significativa na produção de hormônio", sourceBody: "ATA" },
      { cause: "Uma variação normal que se resolve por conta própria", sourceBody: "AACE/ATA" },
      { cause: "Uma alteração em fase inicial que os médicos costumam acompanhar antes de qualquer conduta", sourceBody: "ATA" },
    ],
    cannotDetermine: "Esse padrão da tireoide descreve onde os números estão, não se algum tratamento é necessário — isso é decidido com repetição do exame, dosagem de anticorpos e como você se sente.",
    faqs: [
      { q: "TSH alto com FT4 normal significa que preciso de tratamento?", a: "Não necessariamente. Esse padrão muitas vezes representa uma variação que se resolve sozinha [AACE/ATA] ou uma alteração inicial que o médico prefere acompanhar antes de qualquer conduta [ATA]. A decisão é sempre individual e do seu médico." },
      { q: "Posso me sentir bem mesmo com esse resultado?", a: "Sim. Muitas pessoas com esse padrão se sentem completamente bem, e ele é frequentemente descoberto por acaso em exames de rotina." },
      { q: "Preciso repetir o exame?", a: "O médico costuma pedir uma repetição do TSH ao longo do tempo, muitas vezes junto com anticorpos, antes de qualquer decisão [ATA]. Um único resultado não define a conduta." },
      { q: "Esse padrão vai piorar?", a: "Não é possível prever isso pelo exame. É por acompanhar ao longo do tempo, e não por um único valor, que o médico entende como o quadro evolui." },
    ],
    lastReviewed: "2026-09-14",
  },
  {
    slug: "high-tsh-low-ft4",
    h1: "TSH alto e FT4 baixo: o que isso significa",
    metaDescription: "TSH alto com FT4 baixo é um padrão da tireoide que os médicos reconhecem bem. Entenda o que ele mostra e por que costuma se desenvolver aos poucos.",
    comfortNote: "Ver valores da tireoide sinalizados pode preocupar. Esse é um padrão que os médicos reconhecem com frequência e que costuma se desenvolver lentamente, o que dá tempo para entendê-lo com calma.",
    whyTogether: "o médico lê o sinal (TSH) e o hormônio (FT4) como uma única imagem",
    commonCauses: [
      { cause: "A tireoide produzindo menos hormônio que o habitual", sourceBody: "ATA" },
      { cause: "Uma tendência autoimune que os médicos costumam verificar", sourceBody: "AACE/ATA" },
      { cause: "Uma alteração que muitas vezes se desenvolve de forma gradual ao longo do tempo", sourceBody: "ATA" },
    ],
    cannotDetermine: "Esse padrão descreve onde os números da tireoide estão, não a causa nem o plano — anticorpos, um exame repetido e os seus sintomas entram todos nessa avaliação.",
    faqs: [
      { q: "O que TSH alto com FT4 baixo mostra?", a: "Esse padrão costuma refletir a tireoide produzindo menos hormônio que o habitual [ATA], mas mostra apenas onde os números estão, sem apontar a causa. A investigação completa é feita pelo médico." },
      { q: "Por que o médico pede anticorpos?", a: "Porque uma tendência autoimune é uma das coisas que os médicos costumam verificar diante desse padrão [AACE/ATA]. Isso ajuda a entender o quadro, mas o exame sozinho não fecha nada." },
      { q: "Isso aparece de repente?", a: "Em geral não. Esse tipo de alteração costuma se desenvolver de forma gradual ao longo do tempo [ATA], o que dá margem para acompanhá-la com calma." },
      { q: "Vou precisar repetir o exame?", a: "Provavelmente sim. Um exame repetido, junto com seus sintomas, faz parte da avaliação [ATA]. Converse com o seu médico sobre os próximos passos." },
    ],
    lastReviewed: "2026-09-14",
  },
  {
    slug: "high-hba1c-high-triglycerides-low-hdl",
    h1: "HbA1c alta, triglicérides altos e HDL baixo: o que isso significa",
    metaDescription: "HbA1c alta com triglicérides altos e HDL baixo formam um padrão que os médicos costumam ler em conjunto. Veja o que ele mostra e o papel dos hábitos.",
    comfortNote: "Ver três valores ligados a açúcar e gorduras juntos pode parecer demais. Esse é um padrão que os médicos costumam ver em conjunto, e os hábitos do dia a dia têm um papel importante nele.",
    whyTogether: "o médico costuma ler o açúcar de longo prazo e essas duas gorduras do sangue como um único grupo",
    commonCauses: [
      { cause: "Uma alimentação rica em carboidratos refinados e açúcares", sourceBody: "ADA" },
      { cause: "Baixo nível de atividade física", sourceBody: "RSSDI" },
      { cause: "Uma tendência familiar para esse padrão", sourceBody: "ADA" },
    ],
    cannotDetermine: "Esses números de açúcar e gorduras descrevem um padrão, não um veredito sobre o seu risco geral, que o médico avalia junto com pressão arterial, peso e histórico.",
    faqs: [
      { q: "Esses três valores juntos indicam diabetes?", a: "O padrão não confirma nenhum diagnóstico por si só; ele apenas mostra como esses números de açúcar e gorduras se comportam juntos. Só o seu médico, avaliando o conjunto, pode interpretar o que isso significa para você." },
      { q: "Os hábitos influenciam esse resultado?", a: "Sim, de forma importante. Uma alimentação rica em carboidratos refinados e açúcares [ADA] e o baixo nível de atividade física [RSSDI] costumam contribuir para esse padrão, e há também uma tendência familiar [ADA]." },
      { q: "Dá para melhorar esses números?", a: "Como os hábitos têm um papel relevante nesse padrão, muitas vezes há espaço para trabalhar junto com o médico. Ele poderá orientar mudanças adequadas ao seu caso." },
      { q: "Esse padrão define meu risco cardíaco?", a: "Não. Ele descreve o comportamento desses números, mas o risco geral é avaliado pelo médico considerando também pressão arterial, peso e histórico." },
    ],
    lastReviewed: "2026-09-14",
  },
  {
    slug: "high-alt-high-ggt",
    h1: "ALT alta e GGT alta: o que isso significa",
    metaDescription: "ALT e GGT elevadas mostram que o fígado está sob estresse, mas não o motivo. Entenda esse padrão de enzimas hepáticas e suas causas comuns.",
    comfortNote: "Dois valores ligados ao fígado fora da faixa do laboratório podem alarmar. Esse padrão tem várias causas comuns e reversíveis e aparece com frequência em check-ups de rotina.",
    whyTogether: "o médico costuma ler essas enzimas do fígado como um grupo",
    commonCauses: [
      { cause: "Acúmulo de gordura no fígado, muito comum e que muitas vezes responde a mudanças na alimentação", sourceBody: "AASLD" },
      { cause: "Uso recente de certos medicamentos ou suplementos", sourceBody: "AASLD" },
      { cause: "Consumo de álcool maior que o habitual", sourceBody: "AASLD" },
    ],
    cannotDetermine: "Enzimas do fígado elevadas mostram que o fígado está sendo exigido, mas não por quê — álcool, medicamentos, alimentação e outros exames entram todos na resposta.",
    faqs: [
      { q: "ALT e GGT altas significam doença no fígado?", a: "Não por si só. Esse padrão mostra que o fígado está sob estresse, mas não a causa. O acúmulo de gordura no fígado, por exemplo, é muito comum e costuma responder a mudanças na alimentação [AASLD]. A interpretação cabe ao médico." },
      { q: "Remédios podem elevar essas enzimas?", a: "Sim. O uso recente de certos medicamentos ou suplementos pode influenciar esse padrão [AASLD]. Informe ao seu médico tudo o que você tem tomado, sem interromper nada por conta própria." },
      { q: "Essas alterações podem melhorar?", a: "Muitas vezes sim, pois esse padrão tem causas comuns e reversíveis, como o acúmulo de gordura, que responde a ajustes na dieta [AASLD]. O médico orienta o caminho conforme o seu caso." },
      { q: "O álcool tem relação?", a: "Pode ter. Um consumo de álcool maior que o habitual é uma das causas comuns desse padrão [AASLD]. Vale conversar abertamente com o médico sobre isso." },
    ],
    lastReviewed: "2026-09-14",
  },
  {
    slug: "high-ldl-high-triglycerides-low-hdl",
    h1: "LDL alto, triglicérides altos e HDL baixo: o que isso significa",
    metaDescription: "LDL alto, triglicérides altos e HDL baixo formam um padrão de gorduras no sangue. Veja o que o equilíbrio entre esses valores mostra ao médico.",
    comfortNote: "Ver vários valores de colesterol sinalizados ao mesmo tempo pode parecer demais. Esse é um padrão comum, e os hábitos do dia a dia têm um papel importante, o que costuma significar que há algo a se trabalhar.",
    whyTogether: "o equilíbrio entre essas gorduras do sangue importa mais para o médico do que qualquer número isolado",
    commonCauses: [
      { cause: "Uma alimentação com mais gordura saturada e carboidratos refinados", sourceBody: "NCEP ATP III" },
      { cause: "Menor nível de atividade física", sourceBody: "NCEP ATP III" },
      { cause: "Uma tendência familiar para esse padrão", sourceBody: "NCEP ATP III" },
    ],
    cannotDetermine: "Esse padrão de gorduras descreve o equilíbrio entre os seus números de colesterol, não o seu risco cardíaco geral, que o médico avalia junto com pressão arterial, histórico familiar e outros fatores.",
    faqs: [
      { q: "Por que o médico olha os três valores juntos?", a: "Porque o equilíbrio entre essas gorduras importa mais que qualquer número isolado. O padrão descreve como LDL, triglicérides e HDL se comportam em conjunto, e a leitura completa é feita pelo médico." },
      { q: "Os hábitos influenciam esse padrão?", a: "Sim. Uma alimentação com mais gordura saturada e carboidratos refinados [NCEP ATP III] e um nível menor de atividade física [NCEP ATP III] costumam contribuir, e há também uma tendência familiar [NCEP ATP III]." },
      { q: "Esse resultado define meu risco de infarto?", a: "Não. Ele mostra o equilíbrio dos seus números de colesterol, mas o risco geral é avaliado pelo médico junto com pressão, histórico familiar e outros fatores." },
      { q: "Dá para melhorar esse padrão?", a: "Como os hábitos têm um papel relevante, geralmente há algo a se trabalhar junto com o médico, que poderá orientar mudanças adequadas ao seu caso." },
    ],
    lastReviewed: "2026-09-14",
  },
  {
    slug: "low-hemoglobin-high-rdw",
    h1: "Hemoglobina baixa e RDW alto: o que isso significa",
    metaDescription: "Hemoglobina baixa com RDW alto indica hemácias de tamanhos desiguais em menor número. Entenda o que esse padrão mostra e suas causas comuns.",
    comfortNote: "Ver valores do hemograma sinalizados pode preocupar. Hemácias de tamanhos desiguais com contagem baixa são um achado comum e costumam ter causas simples e fáceis de verificar.",
    whyTogether: "hemácias de tamanhos desiguais com contagem baixa orientam quais exames o médico considera a seguir",
    commonCauses: [
      { cause: "Ferro, vitamina B12 ou ácido fólico abaixo do que o corpo precisa", sourceBody: "BSH" },
      { cause: "O corpo se recuperando de uma doença recente ao longo de algumas semanas", sourceBody: "WHO" },
      { cause: "Menor consumo de ferro na alimentação do dia a dia", sourceBody: "ICMR-NIN" },
    ],
    cannotDetermine: "Hemácias de tamanhos desiguais com contagem baixa descrevem o resultado, não o motivo. Sozinho, esse padrão não diz qual deficiência ou processo está por trás.",
    faqs: [
      { q: "O que RDW alto com hemoglobina baixa indica?", a: "Indica que as hemácias têm tamanhos desiguais e estão em menor número. Isso pode acompanhar reservas de ferro, B12 ou ácido fólico abaixo do necessário [BSH], mas o padrão sozinho não confirma a causa." },
      { q: "A alimentação pode influenciar?", a: "Pode. Um menor consumo de ferro no dia a dia é uma das causas comuns desse padrão [ICMR-NIN]. Converse com o médico antes de mudar a dieta ou iniciar suplementos." },
      { q: "Uma doença recente tem relação?", a: "Pode ter. O corpo se recuperando de uma doença recente ao longo de algumas semanas às vezes se reflete nesse padrão [WHO]. O médico considera seu histórico na avaliação." },
      { q: "Devo me preocupar?", a: "É natural se preocupar, mas esse é um achado comum e costuma ter causas simples de verificar. Leve o resultado ao seu médico para a avaliação completa." },
    ],
    lastReviewed: "2026-09-14",
  },
  {
    slug: "high-wbc-high-neutrophils",
    h1: "Leucócitos altos e neutrófilos altos: o que isso significa",
    metaDescription: "Leucócitos altos com neutrófilos altos costumam refletir uma resposta comum do corpo. Entenda o que esse padrão do hemograma mostra.",
    comfortNote: "Ver valores de leucócitos sinalizados pode alarmar. Uma contagem elevada com mais neutrófilos é um dos achados mais comuns e, muitas vezes, reflete uma resposta que o corpo faz no dia a dia.",
    whyTogether: "o médico lê a contagem total de leucócitos junto com a proporção de neutrófilos",
    commonCauses: [
      { cause: "Uma infecção recente à qual o corpo está respondendo", sourceBody: "BSH" },
      { cause: "Estresse físico ou exercício recente", sourceBody: "BSH" },
      { cause: "O corpo se recuperando de uma doença recente", sourceBody: "WHO" },
    ],
    cannotDetermine: "Uma contagem elevada de neutrófilos pode acompanhar situações comuns, como uma infecção recente, estresse ou exercício. Sozinho, esse padrão não diz a causa.",
    faqs: [
      { q: "Leucócitos e neutrófilos altos significam infecção grave?", a: "Não necessariamente. Esse padrão costuma acompanhar situações comuns, como uma infecção recente à qual o corpo responde [BSH], mas sozinho não confirma a causa. O médico interpreta o resultado com o seu contexto." },
      { q: "Exercício ou estresse podem elevar esses valores?", a: "Podem. Estresse físico ou exercício recente estão entre as causas comuns desse padrão [BSH]. Vale mencionar ao médico se você treinou ou passou por algo estressante antes do exame." },
      { q: "Uma doença recente tem relação?", a: "Pode ter. O corpo se recuperando de uma doença recente às vezes se reflete nesse padrão [WHO]. Informe seu médico sobre quadros recentes." },
      { q: "Devo me preocupar ao ver esses valores marcados?", a: "É compreensível, mas esse é um dos achados mais comuns e muitas vezes reflete uma resposta comum do corpo. Leve o exame ao médico para a avaliação adequada." },
    ],
    lastReviewed: "2026-09-14",
  },
  {
    slug: "normal-creatinine-low-egfr",
    h1: "Creatinina normal e TFGe baixa: o que isso significa",
    metaDescription: "Creatinina normal com TFGe baixa pode refletir idade ou massa muscular. Entenda por que essa combinação aparece e por que a repetição do exame importa.",
    comfortNote: "Ver uma creatinina normal, mas uma TFGe mais baixa, pode confundir. Essa combinação não é incomum, especialmente com o passar dos anos, e muitas vezes reflete como o cálculo leva em conta a idade e o tamanho do corpo.",
    whyTogether: "a TFGe é estimada a partir da creatinina junto com idade e sexo",
    commonCauses: [
      { cause: "Variação normal conforme idade, sexo e composição corporal", sourceBody: "KDIGO" },
      { cause: "Massa muscular menor do que o cálculo pressupõe", sourceBody: "KDIGO" },
    ],
    cannotDetermine: "Uma creatinina dentro da faixa com uma TFGe baixa pode refletir idade ou massa muscular, então um único resultado não confirma a saúde dos rins — o que conta é repetir ao longo do tempo.",
    faqs: [
      { q: "TFGe baixa com creatinina normal significa problema nos rins?", a: "Não por si só. Essa combinação pode refletir variação normal conforme idade, sexo e composição corporal [KDIGO]. Um único resultado não confirma nada sobre a saúde dos rins." },
      { q: "Por que a TFGe está baixa se a creatinina está normal?", a: "Porque a TFGe é estimada a partir da creatinina junto com idade e sexo. Uma massa muscular menor do que o cálculo pressupõe também pode influenciar o valor [KDIGO]." },
      { q: "Preciso repetir o exame?", a: "Em geral, o que conta é repetir ao longo do tempo, já que um único resultado não confirma a saúde dos rins. O seu médico definirá quando refazer." },
      { q: "Isso é comum com a idade?", a: "Sim, essa combinação não é incomum, especialmente com o passar dos anos, e muitas vezes reflete como o cálculo leva em conta a idade e o tamanho do corpo [KDIGO]." },
    ],
    lastReviewed: "2026-09-14",
  },
];

export function getPTPatternPage(slug: string): LangPatternPage | null {
  return PT_PATTERN_PAGES.find((p) => p.slug === slug) ?? null;
}
