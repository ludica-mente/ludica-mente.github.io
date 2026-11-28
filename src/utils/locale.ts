export type Locale = 'pt-BR' | 'en' | 'es';
export const LOCALE_KEY = 'ludicamente.locale';
export function parseLocale(value: unknown): Locale {
  return value === 'en' || value === 'es' ? value : 'pt-BR';
}
const pt = {
  language: 'Idioma', appearance: 'Aparência', system: 'Sistema', light: 'Claro', dark: 'Escuro',
  home: 'Início', pages: 'Orientações', learn: 'Descobrir', child: 'Brincar juntos', childShort: 'Criança', family: 'Vida em família', familyShort: 'Família',
  backHome: 'Voltar para a página inicial', search: 'Buscar no portal', decrease: 'Diminuir fonte', increase: 'Aumentar fonte', about: 'Nossa equipe', responsible: 'Nossa equipe',
  aiUnavailable: 'IA indisponível nesta prévia', ai: 'IA em preparação', nav: 'Navegação principal',
  subtitle: 'Orientação Parental · Portal das famílias', specialty: 'Psicologia, psicopedagogia e estudos',
  preview: 'Prévia técnica V0.5.18 · em homologação. IA, agendamentos, mensagens e acesso administrativo estão desativados. Não insira dados pessoais.',
  translationNotice: '', footerTitle: 'Ludicamente, Orientação Parental', footerDescription: 'Conteúdos de Psicologia, Psicopedagogia, Neurodiversidade e Orientação Parental em linguagem acolhedora para famílias.',
  admin: 'Administração em preparação', support: 'Atendimento e apoio', locations: 'Sala Multissensorial · Centro de Convivência Infantil · Nova Bandeirantes/MT', hours: 'Segunda a sexta, 7h às 17h (confirmar disponibilidade)', disclaimer: 'Este portal tem caráter educativo e de apoio às famílias; não substitui avaliação ou atendimento clínico individualizado.',
};
export const messages: Record<Locale, typeof pt> = {
  'pt-BR': pt,
  en: {
    language: 'Language', appearance: 'Appearance', system: 'System', light: 'Light', dark: 'Dark',
    home: 'Home', pages: 'Guidance', learn: 'Discover', child: 'Play together', childShort: 'Child', family: 'Family life', familyShort: 'Family',
    backHome: 'Go to the home page', search: 'Search the portal', decrease: 'Decrease font size', increase: 'Increase font size', about: 'About', responsible: 'Our team',
    aiUnavailable: 'AI unavailable in this preview', ai: 'AI in preparation', nav: 'Main navigation',
    subtitle: 'Parenting guidance · Family portal', specialty: 'Psychology, educational psychology and studies',
    preview: 'Technical preview V0.5.18 · under testing. AI, appointments, messages and administrative access are disabled. Do not enter personal information.',
    translationNotice: 'Translation in progress. Navigation, core controls, the communication board and many games are available in English. Articles, printable materials and some educational activities remain in Brazilian Portuguese.',
    footerTitle: 'Ludicamente, Parenting guidance', footerDescription: 'Accessible, welcoming information for families about psychology, educational psychology, neurodiversity and parenting.',
    admin: 'Administration in preparation', support: 'Services and support', locations: 'Multisensory Room · Child Community Center · Nova Bandeirantes/MT', hours: 'Monday to Friday, 7 am–5 pm (confirm availability)', disclaimer: 'This portal provides educational information and family support; it does not replace individual clinical assessment or care.',
  },
  es: {
    language: 'Idioma', appearance: 'Apariencia', system: 'Sistema', light: 'Claro', dark: 'Oscuro',
    home: 'Inicio', pages: 'Orientaciones', learn: 'Descubrir', child: 'Jugar juntos', childShort: 'Niños', family: 'Vida en familia', familyShort: 'Familia',
    backHome: 'Volver a la página de inicio', search: 'Buscar en el portal', decrease: 'Reducir el tamaño de letra', increase: 'Aumentar el tamaño de letra', about: 'Acerca de', responsible: 'Nuestro equipo',
    aiUnavailable: 'IA no disponible en esta versión preliminar', ai: 'IA en preparación', nav: 'Navegación principal',
    subtitle: 'Orientación parental · Portal de las familias', specialty: 'Psicología, psicopedagogía y estudios',
    preview: 'Versión técnica preliminar V0.5.18 · en pruebas. La IA, las citas, los mensajes y el acceso administrativo están desactivados. No introduzca datos personales.',
    translationNotice: 'Traducción en curso. La navegación, los controles principales, el tablero de comunicación y muchos juegos están disponibles en español. Los artículos, materiales imprimibles y algunas actividades educativas siguen en portugués brasileño.',
    footerTitle: 'Ludicamente, Orientación parental', footerDescription: 'Contenidos de psicología, psicopedagogía, neurodiversidad y orientación parental en un lenguaje cercano para las familias.',
    admin: 'Administración en preparación', support: 'Atención y apoyo', locations: 'Sala Multisensorial · Centro de Convivencia Infantil · Nova Bandeirantes/MT', hours: 'Lunes a viernes, 7–17 h (confirmar disponibilidad)', disclaimer: 'Este portal tiene una finalidad educativa y de apoyo a las familias; no sustituye la evaluación ni la atención clínica individualizada.',
  },
};
