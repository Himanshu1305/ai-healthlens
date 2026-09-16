/**
 * content/es/patterns.ts — NIGHT5 Task 17 — Spanish pattern pages, written natively
 * (not translated). Same slugs as the English pattern pages (hreflang counterparts).
 * T2 holds: no diagnosis, prediction or medicine.
 */
import type { LangPatternPage } from "@/content/i18n/pattern-types";

export const ES_PATTERN_PAGES: LangPatternPage[] = [
  {
    slug: "low-hemoglobin-low-mcv",
    h1: "Hemoglobina baja y VCM bajo: qué significa",
    metaDescription: "Hemoglobina baja con VCM bajo indica glóbulos rojos pequeños. Descubre por qué un médico lee estos dos valores juntos y sus causas frecuentes.",
    comfortNote: "Ver dos valores del hemograma marcados puede inquietar. Es uno de los patrones más habituales en los análisis de sangre y, con mucha frecuencia, responde a causas sencillas y abordables.",
    whyTogether: "un médico lee el recuento sanguíneo junto con el tamaño de los glóbulos rojos para ver la forma que tiene el resultado",
    commonCauses: [
      { cause: "El hierro de los alimentos no se está absorbiendo tan bien como de costumbre", sourceBody: "BSH" },
      { cause: "Mayor necesidad de hierro durante el embarazo o el crecimiento", sourceBody: "WHO" },
      { cause: "Un menor aporte de hierro en la alimentación diaria", sourceBody: "ICMR-NIN" },
    ],
    cannotDetermine: "Esta combinación describe la forma del resultado, no su causa. Por sí sola no puede decirte por qué los glóbulos rojos son pequeños, ya que eso depende del estado del hierro, la alimentación, posibles pérdidas de sangre y tu historia clínica.",
    faqs: [
      { q: "¿Qué significa tener glóbulos rojos pequeños?", a: "El VCM mide el tamaño medio de los glóbulos rojos. Cuando es bajo, indica que las células son más pequeñas de lo habitual; una causa frecuente es que el aporte o la absorción de hierro sea menor de lo que el cuerpo necesita [BSH]." },
      { q: "¿Este patrón siempre se debe a falta de hierro?", a: "No necesariamente. Aunque el hierro bajo es una causa común [BSH], el patrón describe la forma del resultado, no su origen. Solo tu médico, con más pruebas y tu historia, puede aclararlo." },
      { q: "¿Puede influir mi alimentación en este resultado?", a: "Sí. Una dieta con menor aporte de hierro puede contribuir a este patrón [ICMR-NIN], y las necesidades de hierro también aumentan en etapas como el embarazo o el crecimiento [WHO]." },
      { q: "¿Qué debo hacer con estos valores?", a: "Lleva el informe completo a tu médico. Este patrón orienta hacia qué pruebas conviene revisar, pero la decisión sobre los siguientes pasos corresponde siempre a un profesional." },
    ],
    lastReviewed: "2026-09-14",
  },
  {
    slug: "low-hemoglobin-high-mcv",
    h1: "Hemoglobina baja y VCM alto: qué significa",
    metaDescription: "Hemoglobina baja con VCM alto señala glóbulos rojos más grandes. Conoce por qué un médico interpreta estos valores juntos y sus causas frecuentes.",
    comfortNote: "Ver dos valores del hemograma marcados puede desconcertar. Es un patrón habitual en los análisis de sangre y suele orientar al médico hacia un pequeño grupo de comprobaciones sencillas.",
    whyTogether: "unos glóbulos rojos más grandes con un recuento bajo orientan al médico hacia un conjunto concreto de pruebas",
    commonCauses: [
      { cause: "Niveles de vitamina B12 o de folato más bajos de lo que el cuerpo necesita", sourceBody: "BSH" },
      { cause: "Un menor aporte de vitamina B12 en la dieta, algo frecuente en una alimentación mayormente vegetal", sourceBody: "ICMR-NIN" },
      { cause: "Un cambio reciente en la alimentación o en la forma de absorber los nutrientes", sourceBody: "WHO" },
    ],
    cannotDetermine: "Unos glóbulos rojos más grandes con un recuento bajo describen el resultado, no la causa. Por sí solo, este patrón no puede indicar si hay B12, folato u otro factor detrás; eso requiere más pruebas.",
    faqs: [
      { q: "¿Por qué los glóbulos rojos aparecen más grandes?", a: "El VCM alto indica que las células son de mayor tamaño de lo habitual. Una causa frecuente es que la vitamina B12 o el folato estén más bajos de lo que el cuerpo necesita [BSH]." },
      { q: "¿Tiene relación con una dieta vegetariana o vegana?", a: "Puede tenerla. Un menor aporte de vitamina B12 es más común en una alimentación mayormente vegetal [ICMR-NIN], pero solo con más pruebas se puede confirmar el origen." },
      { q: "¿Este patrón indica algo grave?", a: "El patrón solo describe la forma del resultado. Suele orientar hacia comprobaciones sencillas como B12 o folato, y un cambio reciente en la dieta o en la absorción también puede influir [WHO]." },
      { q: "¿Qué hago con estos resultados?", a: "Comparte el informe con tu médico. Él decidirá qué pruebas adicionales tienen sentido para entender el resultado en tu caso." },
    ],
    lastReviewed: "2026-09-14",
  },
  {
    slug: "high-tsh-normal-ft4",
    h1: "TSH alta y FT4 normal: qué significa",
    metaDescription: "TSH alta con FT4 normal es un hallazgo frecuente. Descubre por qué un médico lee la señal tiroidea junto con la hormona y qué suele valorar después.",
    comfortNote: "Una TSH por encima del rango de tu laboratorio con una T4 normal es un hallazgo frecuente. Muchas personas con este patrón se sienten completamente bien y a menudo se descubre por casualidad en un análisis de rutina.",
    whyTogether: "un médico lee la señal tiroidea (TSH) junto con la hormona tiroidea (FT4)",
    commonCauses: [
      { cause: "La tiroides trabajando algo más de lo habitual sin una caída importante en su producción de hormona", sourceBody: "ATA" },
      { cause: "Una variación normal que se resuelve por sí sola", sourceBody: "AACE/ATA" },
      { cause: "Un cambio en fase inicial que los médicos suelen vigilar antes de tomar cualquier medida", sourceBody: "ATA" },
    ],
    cannotDetermine: "Este patrón tiroideo describe dónde se sitúan los números, no si hace falta algún tratamiento; eso se decide con pruebas repetidas, anticuerpos y cómo te sientes.",
    faqs: [
      { q: "¿Qué significa una TSH alta con la FT4 normal?", a: "Suele indicar que la tiroides trabaja algo más de lo habitual sin que baje de forma importante su producción de hormona [ATA]. La FT4 dentro del rango muestra que el nivel de hormona se mantiene." },
      { q: "¿Necesito tratamiento?", a: "El patrón por sí solo no lo determina. La decisión se toma con una prueba repetida, anticuerpos y tus síntomas [AACE/ATA]; a veces es una variación normal que se resuelve sola." },
      { q: "¿Por qué a veces solo se vigila sin hacer nada?", a: "Puede tratarse de un cambio en fase inicial que los médicos suelen monitorizar antes de actuar [ATA], repitiendo el análisis con el tiempo." },
      { q: "¿Debo preocuparme si me siento bien?", a: "Muchas personas con este patrón se sienten completamente bien. Comenta el resultado con tu médico, que valorará si conviene repetir la prueba." },
    ],
    lastReviewed: "2026-09-14",
  },
  {
    slug: "high-tsh-low-ft4",
    h1: "TSH alta y FT4 baja: qué significa",
    metaDescription: "TSH alta con FT4 baja es un patrón que los médicos reconocen. Conoce por qué se leen juntas la señal y la hormona tiroidea y qué se valora después.",
    comfortNote: "Ver valores tiroideos marcados puede inquietar. Es un patrón que los médicos ven con regularidad y que suele desarrollarse despacio, lo que da tiempo a entenderlo bien.",
    whyTogether: "un médico lee la señal (TSH) y la hormona (FT4) como una sola imagen",
    commonCauses: [
      { cause: "La tiroides produciendo menos hormona de lo habitual", sourceBody: "ATA" },
      { cause: "Una tendencia autoinmune que los médicos suelen comprobar", sourceBody: "AACE/ATA" },
      { cause: "Un cambio que a menudo se desarrolla de forma gradual con el tiempo", sourceBody: "ATA" },
    ],
    cannotDetermine: "Este patrón describe dónde se sitúan los números tiroideos, no la causa ni el plan; los anticuerpos, una prueba repetida y tus síntomas también forman parte de esa valoración.",
    faqs: [
      { q: "¿Qué indica una TSH alta con la FT4 baja?", a: "Suele reflejar que la tiroides produce menos hormona de lo habitual [ATA]. La señal (TSH) sube mientras la hormona (FT4) baja, y el médico lee ambos valores en conjunto." },
      { q: "¿Qué pruebas suelen añadirse?", a: "Los médicos a menudo comprueban una tendencia autoinmune [AACE/ATA] y pueden repetir el análisis, teniendo en cuenta también cómo te sientes." },
      { q: "¿Este cambio aparece de golpe?", a: "Con frecuencia se desarrolla de forma gradual con el tiempo [ATA], lo que suele dar margen para entenderlo con calma junto a tu médico." },
      { q: "¿Qué debo hacer con estos valores?", a: "Lleva el informe a tu médico. El patrón orienta las pruebas siguientes, pero la interpretación y las decisiones corresponden siempre a un profesional." },
    ],
    lastReviewed: "2026-09-14",
  },
  {
    slug: "high-hba1c-high-triglycerides-low-hdl",
    h1: "HbA1c alta, triglicéridos altos y HDL bajo: qué significa",
    metaDescription: "HbA1c alta con triglicéridos altos y HDL bajo forman un patrón metabólico. Descubre por qué un médico los lee juntos y qué factores influyen.",
    comfortNote: "Ver tres valores de azúcar y grasas marcados a la vez puede resultar abrumador. Es un patrón que los médicos observan con frecuencia y en el que los hábitos de vida tienen un papel importante.",
    whyTogether: "un médico suele leer el azúcar a largo plazo y estos dos lípidos como un mismo grupo",
    commonCauses: [
      { cause: "Una alimentación rica en carbohidratos refinados y azúcares", sourceBody: "ADA" },
      { cause: "Un nivel bajo de actividad física", sourceBody: "RSSDI" },
      { cause: "Una tendencia familiar hacia este patrón", sourceBody: "ADA" },
    ],
    cannotDetermine: "Estos valores de azúcar y lípidos describen un patrón, no un veredicto sobre tu riesgo global, que un médico pondera junto con la tensión arterial, el peso y tu historia.",
    faqs: [
      { q: "¿Qué relaciona el azúcar y estas grasas en la sangre?", a: "Suelen moverse en la misma dirección, por eso el médico los lee como un mismo grupo. Una dieta rica en carbohidratos refinados y azúcares puede contribuir a este patrón [ADA]." },
      { q: "¿Puedo mejorar estos valores?", a: "Los hábitos de vida influyen de forma importante: un mayor nivel de actividad física suele ser un factor relevante en este patrón [RSSDI]. Tu médico puede orientarte según tu caso." },
      { q: "¿Influye la herencia familiar?", a: "Puede influir. Existe una tendencia familiar hacia este patrón [ADA], aunque la alimentación y la actividad física siguen teniendo un papel destacado." },
      { q: "¿Estos números indican mi riesgo cardiovascular?", a: "No por sí solos. Describen un patrón; el riesgo global lo valora el médico junto con la tensión arterial, el peso y tu historia clínica." },
    ],
    lastReviewed: "2026-09-14",
  },
  {
    slug: "high-alt-high-ggt",
    h1: "ALT alta y GGT alta: qué significa",
    metaDescription: "ALT alta con GGT alta forman un patrón de enzimas hepáticas. Conoce por qué un médico las lee juntas y cuáles son sus causas frecuentes y reversibles.",
    comfortNote: "Dos valores relacionados con el hígado fuera del rango de tu laboratorio pueden alarmar. Este patrón tiene varias causas frecuentes y reversibles, y aparece a menudo en los chequeos de rutina.",
    whyTogether: "un médico suele leer estas enzimas hepáticas como un grupo",
    commonCauses: [
      { cause: "Acumulación de grasa en el hígado, algo muy frecuente que a menudo mejora con cambios en la alimentación", sourceBody: "AASLD" },
      { cause: "El uso reciente de ciertos medicamentos o suplementos", sourceBody: "AASLD" },
      { cause: "Un consumo de alcohol mayor de lo habitual", sourceBody: "AASLD" },
    ],
    cannotDetermine: "Unas enzimas hepáticas elevadas muestran que el hígado está bajo estrés, pero no por qué; el alcohol, los medicamentos, la alimentación y más pruebas contribuyen a la respuesta.",
    faqs: [
      { q: "¿Qué significa tener ALT y GGT altas?", a: "Indican que el hígado está bajo cierto estrés. Una causa muy común es la acumulación de grasa en el hígado, que a menudo mejora con cambios en la alimentación [AASLD]." },
      { q: "¿Pueden estos valores volver a la normalidad?", a: "Este patrón tiene varias causas reversibles. Por ejemplo, reducir un consumo de alcohol mayor de lo habitual es uno de los factores que el médico valora [AASLD]." },
      { q: "¿Los medicamentos pueden alterar estas enzimas?", a: "Sí. El uso reciente de ciertos medicamentos o suplementos puede influir [AASLD]. Comenta con tu médico todo lo que estés tomando." },
      { q: "¿Qué debo hacer con estos resultados?", a: "Lleva el informe a tu médico. El patrón muestra que conviene mirar el hígado con más detalle, pero la causa se aclara con su valoración y más pruebas." },
    ],
    lastReviewed: "2026-09-14",
  },
  {
    slug: "high-ldl-high-triglycerides-low-hdl",
    h1: "LDL alto, triglicéridos altos y HDL bajo: qué significa",
    metaDescription: "LDL alto con triglicéridos altos y HDL bajo forman un patrón lipídico. Descubre por qué al médico le importa el equilibrio entre estos valores.",
    comfortNote: "Ver varios valores de colesterol marcados a la vez puede resultar abrumador. Es un patrón frecuente en el que los hábitos de vida tienen un papel importante, lo que suele significar que hay margen para trabajar.",
    whyTogether: "para un médico, el equilibrio entre estos lípidos importa más que cualquier valor por separado",
    commonCauses: [
      { cause: "Una alimentación más rica en grasas saturadas y carbohidratos refinados", sourceBody: "NCEP ATP III" },
      { cause: "Un nivel más bajo de actividad física", sourceBody: "NCEP ATP III" },
      { cause: "Una tendencia familiar hacia este patrón", sourceBody: "NCEP ATP III" },
    ],
    cannotDetermine: "Este patrón lipídico describe el equilibrio de tus valores de colesterol, no tu riesgo cardiovascular global, que un médico pondera con la tensión arterial, los antecedentes familiares y otros factores.",
    faqs: [
      { q: "¿Por qué se leen juntos el LDL, los triglicéridos y el HDL?", a: "Porque el equilibrio entre ellos dice más que cada número por separado. Una dieta más rica en grasas saturadas y carbohidratos refinados puede contribuir a este patrón [NCEP ATP III]." },
      { q: "¿Puedo mejorar este patrón?", a: "Los hábitos influyen de forma notable: un mayor nivel de actividad física suele ser un factor relevante [NCEP ATP III]. Tu médico puede orientarte según tu situación." },
      { q: "¿Influye la herencia?", a: "Puede influir. Existe una tendencia familiar hacia este patrón [NCEP ATP III], aunque la alimentación y la actividad física siguen teniendo peso." },
      { q: "¿Estos valores definen mi riesgo cardíaco?", a: "No por sí solos. Describen el equilibrio de tu colesterol; el riesgo global lo valora el médico junto con la tensión, los antecedentes familiares y otros factores." },
    ],
    lastReviewed: "2026-09-14",
  },
  {
    slug: "low-hemoglobin-high-rdw",
    h1: "Hemoglobina baja y RDW alto: qué significa",
    metaDescription: "Hemoglobina baja con RDW alto indica glóbulos rojos de tamaño desigual. Conoce por qué el médico lee estos valores juntos y sus causas frecuentes.",
    comfortNote: "Ver valores del hemograma marcados puede inquietar. Un tamaño desigual de los glóbulos rojos con un recuento bajo es un hallazgo frecuente y suele tener causas corrientes y comprobables.",
    whyTogether: "un tamaño desigual de los glóbulos rojos con un recuento bajo orienta al médico sobre qué pruebas considerar a continuación",
    commonCauses: [
      { cause: "Hierro, vitamina B12 o folato más bajos de lo que el cuerpo necesita", sourceBody: "BSH" },
      { cause: "El cuerpo recuperándose de una enfermedad reciente a lo largo de algunas semanas", sourceBody: "WHO" },
      { cause: "Un menor aporte de hierro en la alimentación diaria", sourceBody: "ICMR-NIN" },
    ],
    cannotDetermine: "Un tamaño desigual de los glóbulos rojos con un recuento bajo describe el resultado, no la razón. Por sí solo no puede indicar qué déficit o proceso está detrás.",
    faqs: [
      { q: "¿Qué mide el RDW?", a: "El RDW refleja cuánto varía el tamaño de tus glóbulos rojos. Cuando es alto, indica que hay más diferencia de tamaño de lo habitual; un déficit de hierro, B12 o folato es una causa frecuente [BSH]." },
      { q: "¿Este patrón siempre significa una deficiencia?", a: "No siempre. También puede aparecer mientras el cuerpo se recupera de una enfermedad reciente a lo largo de algunas semanas [WHO]. El patrón describe el resultado, no su causa." },
      { q: "¿Puede influir mi alimentación?", a: "Sí. Un menor aporte de hierro en la dieta diaria puede contribuir a este patrón [ICMR-NIN], junto con otros posibles factores nutricionales." },
      { q: "¿Qué hago con estos valores?", a: "Comparte el informe completo con tu médico. Este patrón orienta hacia qué pruebas revisar, pero la interpretación corresponde a un profesional." },
    ],
    lastReviewed: "2026-09-14",
  },
  {
    slug: "high-wbc-high-neutrophils",
    h1: "Leucocitos altos y neutrófilos altos: qué significa",
    metaDescription: "Leucocitos altos con neutrófilos altos suelen reflejar una respuesta corriente del cuerpo. Conoce por qué el médico lee estos valores juntos.",
    comfortNote: "Ver valores de glóbulos blancos marcados puede alarmar. Un recuento elevado con más neutrófilos es uno de los hallazgos más frecuentes y, muy a menudo, refleja una respuesta cotidiana del cuerpo.",
    whyTogether: "un médico lee el recuento total de glóbulos blancos junto con la proporción de neutrófilos",
    commonCauses: [
      { cause: "Una infección reciente a la que el cuerpo está respondiendo", sourceBody: "BSH" },
      { cause: "Estrés físico o ejercicio reciente", sourceBody: "BSH" },
      { cause: "El cuerpo recuperándose de una enfermedad reciente", sourceBody: "WHO" },
    ],
    cannotDetermine: "Un recuento de neutrófilos elevado puede seguir a cosas corrientes como una infección reciente, el estrés o el ejercicio. Por sí solo, este patrón no puede indicar la causa.",
    faqs: [
      { q: "¿Qué significa tener leucocitos y neutrófilos altos?", a: "Suele reflejar una respuesta del cuerpo. Una infección reciente a la que el organismo está respondiendo es una de las causas más comunes [BSH]." },
      { q: "¿El ejercicio o el estrés pueden subir estos valores?", a: "Sí. El estrés físico o el ejercicio reciente pueden elevar el recuento de neutrófilos [BSH], por eso el momento del análisis puede influir en el resultado." },
      { q: "¿Este patrón indica algo grave?", a: "Por sí solo no puede indicar la causa. A menudo refleja que el cuerpo se está recuperando de una enfermedad reciente [WHO] u otra respuesta cotidiana." },
      { q: "¿Qué debo hacer con estos resultados?", a: "Coméntalos con tu médico, indicándole si has tenido alguna infección o ejercicio reciente. Él valorará si conviene repetir el análisis." },
    ],
    lastReviewed: "2026-09-14",
  },
  {
    slug: "normal-creatinine-low-egfr",
    h1: "Creatinina normal y TFGe baja: qué significa",
    metaDescription: "Creatinina normal con TFGe baja puede reflejar la edad o la masa muscular. Descubre por qué la TFGe se calcula a partir de la creatinina y qué cuenta.",
    comfortNote: "Ver una creatinina normal pero una TFGe más baja puede resultar confuso. Esta combinación no es rara, sobre todo a medida que cumplimos años, y a menudo refleja cómo el cálculo tiene en cuenta la edad y el tamaño corporal.",
    whyTogether: "la TFGe se estima a partir de la creatinina junto con la edad y el sexo",
    commonCauses: [
      { cause: "Una variación normal según la edad, el sexo y la composición corporal", sourceBody: "KDIGO" },
      { cause: "Una masa muscular más baja de lo que asume el cálculo", sourceBody: "KDIGO" },
    ],
    cannotDetermine: "Una creatinina dentro del rango con una TFGe baja puede reflejar la edad o la masa muscular, por lo que una sola lectura no confirma el estado del riñón; lo que cuenta es repetirla a lo largo del tiempo.",
    faqs: [
      { q: "¿Cómo se relacionan la creatinina y la TFGe?", a: "La TFGe no se mide directamente: se estima a partir de la creatinina junto con la edad y el sexo. Por eso una creatinina normal puede acompañarse de una TFGe más baja [KDIGO]." },
      { q: "¿Una TFGe baja significa que mi riñón funciona mal?", a: "No necesariamente. Puede reflejar una variación normal según la edad, el sexo y la composición corporal [KDIGO]. Una sola lectura no confirma el estado del riñón." },
      { q: "¿Influye la masa muscular en este resultado?", a: "Sí. Si tu masa muscular es más baja de lo que asume el cálculo, la TFGe puede salir más baja [KDIGO], aun con una creatinina normal." },
      { q: "¿Qué debo hacer con estos valores?", a: "Comenta el resultado con tu médico. Repetir la prueba a lo largo del tiempo es lo que aporta información fiable sobre la función renal." },
    ],
    lastReviewed: "2026-09-14",
  },
];

export function getESPatternPage(slug: string): LangPatternPage | null {
  return ES_PATTERN_PAGES.find((p) => p.slug === slug) ?? null;
}
