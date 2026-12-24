export const ARTICLES = ['der', 'die', 'das'] as const;

export type Article = (typeof ARTICLES)[number];
