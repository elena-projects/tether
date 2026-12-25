export const MIN_LETTER_CHARACTERS = 24;

export const countLetterCharacters = text => (text.match(/[\p{L}\p{N}]/gu) || []).length;
