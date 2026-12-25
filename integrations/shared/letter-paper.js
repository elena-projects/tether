export const LETTER_PAPERS = [
  { id: 'linen', zh: '暖米色', en: 'Warm linen' },
  { id: 'sage', zh: '鼠尾草绿', en: 'Soft sage' },
  { id: 'clay', zh: '陶土粉', en: 'Rose clay' },
  { id: 'dusk', zh: '暮色蓝', en: 'Dusk blue' },
];

export const DEFAULT_LETTER_PAPER = 'linen';
export const isLetterPaper = value => LETTER_PAPERS.some(paper => paper.id === value);
