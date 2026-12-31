import type { Locator, Page } from '@playwright/test';

/** Each page is scanned only once content that loads in `onMount` is on screen. */
export const pages: [path: string, title: string, loaded: (page: Page) => Locator][] = [
	['/', 'German Review', (page) => page.getByTestId('dashboard')],
	[
		'/settings',
		'Settings – German Review',
		(page) => page.getByRole('heading', { level: 1, name: 'Settings' })
	],
	[
		'/flashcards',
		'Flashcards – German Review',
		(page) => page.getByRole('heading', { level: 1, name: 'Flashcards' })
	],
	[
		'/flashcards/a1-food',
		'Food – German Review',
		(page) => page.getByRole('heading', { level: 1 })
	],
	['/flashcards/a1-food/study', 'Study Food – German Review', (page) => page.getByTestId('front')],
	[
		'/flashcards/a1-food/gender',
		'Gender drill Food – German Review',
		(page) => page.getByTestId('lemma')
	],
	[
		'/flashcards/zz-nope',
		'Page not found – German Review',
		(page) => page.getByRole('heading', { level: 1, name: 'Page not found' })
	],
	[
		'/grammar/zz-nope',
		'Page not found – German Review',
		(page) => page.getByRole('heading', { level: 1, name: 'Page not found' })
	],
	[
		'/grammar',
		'Grammar – German Review',
		(page) => page.getByRole('heading', { level: 1, name: 'Grammar' })
	],
	[
		'/grammar/e2e-haben',
		'haben in the present tense – German Review',
		(page) => page.getByRole('heading', { level: 1 })
	],
	[
		'/grammar/e2e-haben/practice',
		'Practise haben in the present tense – German Review',
		(page) => page.getByTestId('sentence')
	],
	[
		'/grammar/e2e-order/practice',
		'Practise word order – German Review',
		(page) => page.getByTestId('order-prompt')
	],
	[
		'/grammar/practice',
		'Grammar practice – German Review',
		(page) => page.getByText('Choose your level')
	],
	[
		'/search',
		'Search – German Review',
		(page) => page.getByRole('heading', { level: 1, name: 'Search' })
	],
	['/review', 'Review – German Review', (page) => page.getByText('Nothing to review')],
	['/weak-spots', 'Weak spots – German Review', (page) => page.getByText('No weak spots')],
	[
		'/zz-nope',
		'Page not found – German Review',
		(page) => page.getByRole('heading', { level: 1, name: 'Page not found' })
	]
];
