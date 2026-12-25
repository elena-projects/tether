// Retain stored identifiers so existing letters keep a valid stationery choice.
export const LETTER_PAPERS = [
  { id: 'linen', zh: '细横线', en: 'Fine lines' },
  { id: 'sage', zh: '满版波点', en: 'Soft polka dots' },
  { id: 'clay', zh: '邮戳角标', en: 'Postmark' },
  { id: 'dusk', zh: '一根红线', en: 'A red thread' },
];

export const DEFAULT_LETTER_PAPER = 'linen';
export const isLetterPaper = value => LETTER_PAPERS.some(paper => paper.id === value);
