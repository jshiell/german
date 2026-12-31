import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadContentDir } from '#lib/content/load.ts';
import type { Level } from '#lib/levels.ts';
import { cardsForDeck } from '#lib/flashcards/cards.ts';
import { unmarkedGerman } from '#lib/grammar/explanation.ts';
import { markTyped } from '#lib/flashcards/typed.ts';

const seedDir = path.join(import.meta.dirname, '..', '..', '..', 'content');

describe('seed content', () => {
	const { errors, content } = loadContentDir(seedDir, { lint: true });

	it('validates', () => {
		expect(errors).toEqual([]);
	});

	it.each(['A1', 'A2', 'B1', 'B2'])('gives every %s deck its own title', (level) => {
		const decks = content.decks.filter((d) => d.level === level);
		const titles = decks.map((d) => d.title);

		expect(decks.filter((d) => d.title === undefined).map((d) => d.topic)).toEqual([]);
		expect(new Set(titles).size).toBe(titles.length);
	});

	it.each(['A1', 'A2', 'B1', 'B2'])('marks the German of every %s explanation', (level) => {
		const unmarked = content.grammar
			.filter((p) => p.level === level)
			.flatMap((p) => unmarkedGerman(p.explanation).map((word) => `${p.id}: ${word}`));

		expect(unmarked).toEqual([]);
	});

	it.each(['B1', 'B2'])(
		'does not let a typed %s answer repeat the first word of its bracketed cue',
		(level) => {
			const offenders = content.grammar
				.filter((p) => p.level === level)
				.flatMap((p) => p.items)
				.filter((item) => item.type === 'typed')
				.filter((item) => {
					const cue = /\(([^()]*)\)$/
						.exec(item.sentence)?.[1]
						?.split(',')[0]
						?.trim()
						.normalize('NFC');
					return (
						cue !== undefined && item.accepted.some((answer) => answer.normalize('NFC') === cue)
					);
				})
				.map((item) => item.id);

			expect(offenders).toEqual([]);
		}
	);

	const typedOutcome = (level: Level, topic: string, id: string, answer: string) => {
		const deck = content.decks.find((d) => d.level === level && d.topic === topic)!;
		const card = cardsForDeck(deck).find((c) => c.word.id === id && c.direction === 'en-de');
		return card && markTyped(card, answer).outcome;
	};

	const SYNONYMS: [Level, string, string, string][] = [
		['A1', 'questions', 'welcher', 'welche'],
		['A1', 'questions', 'welcher', 'welches'],
		['A1', 'school', 'hausaufgabe', 'die Hausaufgaben'],
		['A2', 'phrases', 'ich-haette-gern', 'Ich möchte'],
		['A2', 'phrases', 'das-stimmt', 'Das ist richtig'],
		['A2', 'phrases', 'das-stimmt', 'Stimmt'],
		['A2', 'phrases', 'das-macht-nichts', 'Macht nichts'],
		['A2', 'phrases', 'herzlichen-glueckwunsch', 'Glückwunsch'],
		['A2', 'phrases', 'herzlichen-glueckwunsch', 'Herzliche Glückwünsche'],
		['A2', 'office', 'besprechung', 'die Sitzung'],
		['A2', 'office', 'besprechung', 'das Treffen'],
		['A2', 'office', 'firma', 'das Unternehmen'],
		['A2', 'kitchen', 'ofen', 'der Backofen'],
		['A2', 'mail', 'schicken', 'senden'],
		['A2', 'irregular', 'bekommen', 'erhalten'],
		['A2', 'irregular', 'bekommen', 'kriegen'],
		['A2', 'adverbs', 'allein', 'alleine'],
		['A2', 'adverbs', 'wieder', 'noch einmal'],
		['A2', 'connectors', 'zuerst', 'erst'],
		['A2', 'food', 'haehnchen', 'das Huhn'],
		['A2', 'people', 'leute', 'die Menschen'],
		['A2', 'everyday-verbs', 'putzen', 'sauber machen'],
		['A2', 'everyday-verbs', 'putzen', 'reinigen'],
		['A2', 'character', 'lustig', 'witzig'],
		['A2', 'money', 'quittung', 'der Bon'],
		['B1', 'geography', 'gebiet', 'die Gegend'],
		['B1', 'home-life', 'gegend', 'das Gebiet'],
		['B1', 'qualities', 'gerecht', 'fair'],
		['B1', 'discussion', 'diskutieren', 'besprechen'],
		['B1', 'separable-verbs', 'nachdenken', 'überlegen'],
		['B1', 'separable-verbs', 'vorhaben', 'planen'],
		['B1', 'verbs-life', 'leihen', 'ausleihen'],
		['B1', 'verbs', 'aendern', 'verändern'],
		['B1', 'verbs', 'bedeuten', 'heißen'],
		['B1', 'adverbs', 'besonders', 'vor allem'],
		['B1', 'adverbs', 'sogar', 'selbst'],
		['B1', 'adverbs', 'ploetzlich', 'auf einmal'],
		['B1', 'appliances', 'geschirrspueler', 'die Geschirrspülmaschine'],
		['B1', 'work', 'arbeitnehmer', 'der Angestellte'],
		['B1', 'work', 'arbeitnehmer', 'die Angestellte'],
		['B1', 'internet', 'herunterladen', 'downloaden'],
		['B1', 'internet', 'webseite', 'die Internetseite'],
		['B1', 'reflexive', 'sich-entscheiden', 'beschließen'],
		['B1', 'reflexive', 'sich-bedanken', 'danken'],
		['B1', 'shopping', 'ware', 'die Waren'],
		['B1', 'environment', 'ueberschwemmung', 'das Hochwasser'],
		['B1', 'environment', 'verschmutzung', 'die Umweltverschmutzung'],
		['B1', 'city', 'innenstadt', 'das Zentrum'],
		['B1', 'travel', 'reiseziel', 'das Ziel'],
		['B1', 'public-transport', 'fahrkartenautomat', 'der Ticketautomat'],
		['B1', 'body', 'gehirn', 'das Hirn'],
		['B2', 'research', 'nachweisen', 'beweisen'],
		['B2', 'law', 'beweisen', 'nachweisen'],
		['B2', 'verbs-prepositions-b2', 'leiden-unter', 'leiden an'],
		['B2', 'verbs-prepositions-b2', 'beruhen-auf', 'basieren auf'],
		['B2', 'verbs-prepositions-b2', 'sich-ergeben-aus', 'resultieren aus'],
		['B2', 'nouns-prepositions', 'beteiligung', 'die Teilnahme'],
		['B2', 'careers', 'vorstellungsgespraech', 'das Bewerbungsgespräch'],
		['B2', 'careers', 'vorgesetzte', 'die Vorgesetzte'],
		['B2', 'connectors-adverbs', 'dagegen', 'andererseits'],
		['B2', 'attitudes', 'bedauern', 'bereuen'],
		['B2', 'attitudes', 'einstellung', 'die Haltung'],
		['B2', 'attitudes', 'begeisterung', 'der Enthusiasmus'],
		['B2', 'migration', 'heimat', 'das Heimatland'],
		['B2', 'migration', 'aufenthaltserlaubnis', 'die Aufenthaltsgenehmigung'],
		['B2', 'migration', 'herkunft', 'der Ursprung'],
		['B2', 'energy', 'verbrauch', 'der Konsum'],
		['B2', 'energy', 'einsparen', 'sparen'],
		['B2', 'energy', 'ausstoss', 'die Emission'],
		['B2', 'business', 'produktion', 'die Herstellung'],
		['B2', 'business', 'branche', 'der Sektor'],
		['B2', 'behaviour', 'benehmen', 'das Verhalten'],
		['B2', 'finance', 'zins', 'die Zinsen'],
		['B2', 'politics', 'buendnis', 'die Allianz'],
		['B2', 'politics', 'abgeordnete', 'die Abgeordnete'],
		['B2', 'lifestyle', 'gleichgewicht', 'die Balance'],
		['B2', 'cause-effect', 'hervorrufen', 'provozieren'],
		['B2', 'time-sequence', 'vorangehen', 'vorausgehen'],
		['B2', 'tourism', 'urlaubsort', 'der Ferienort'],
		['B2', 'tourism', 'anreise', 'die Hinreise'],
		['B2', 'infrastructure', 'ausbauen', 'erweitern'],
		['B2', 'development', 'wandel', 'die Änderung'],
		['B2', 'adjectives-formal', 'unerlaesslich', 'unverzichtbar'],
		['B2', 'adjectives-formal', 'ausreichend', 'genügend'],
		['B2', 'adjectives-formal', 'vorlaeufig', 'provisorisch'],
		['B2', 'adjectives-formal', 'umstritten', 'kontrovers'],
		['B2', 'adjectives-formal', 'grundsaetzlich', 'prinzipiell'],
		['B2', 'adjectives-participles', 'begrenzt', 'beschränkt'],
		['B2', 'urban-planning', 'wohnungsnot', 'der Wohnungsmangel'],
		['A1', 'amounts', 'jeder', 'jede'],
		['A1', 'amounts', 'jeder', 'jedes'],
		['A1', 'amounts', 'kein', 'keine'],
		['A1', 'amounts', 'ein-bisschen', 'bisschen'],
		['A1', 'numbers', 'tausend', 'eintausend'],
		['A1', 'verbs', 'kennenlernen', 'kennen lernen'],
		['A2', 'holiday', 'pass', 'der Reisepass'],
		['A2', 'everyday-verbs', 'planen', 'vorhaben'],
		['A2', 'everyday-verbs', 'duschen', 'sich duschen'],
		['B1', 'society', 'jugendliche', 'die Jugendliche'],
		['B1', 'society', 'erwachsene', 'die Erwachsene'],
		['B1', 'society', 'rentner', 'die Rentnerin'],
		['B1', 'opinions', 'ueberlegen', 'nachdenken'],
		['B1', 'work', 'besprechen', 'diskutieren'],
		['B1', 'leisure', 'ausleihen', 'leihen'],
		['B2', 'business', 'unternehmen', 'die Firma'],
		['B2', 'connectors-adverbs', 'dennoch', 'trotzdem'],
		['B2', 'comparison', 'andererseits', 'dagegen'],
		['A1', 'personal', 'nachname', 'der Familienname'],
		['A2', 'small-words', 'trotzdem', 'dennoch'],
		['A2', 'adverbs', 'zusammen', 'gemeinsam'],
		['A2', 'places', 'offen-geoeffnet', 'geöffnet'],
		['A2', 'money', 'kostenlos', 'gratis'],
		['B1', 'opinions', 'ueberlegen', 'sich überlegen'],
		['B1', 'relationships', 'gemeinsam', 'zusammen']
	];

	it.each(SYNONYMS)('accepts %s %s %s answered with %s', (level, topic, id, answer) => {
		expect(typedOutcome(level, topic, id, answer)).toBe('correct');
	});

	const CORE_WORDS: [Level, string[]][] = [
		[
			'A1',
			[
				'Vorname',
				'Nachname',
				'Alter',
				'Hausnummer',
				'Postleitzahl',
				'Geburtsort',
				'verheiratet',
				'ledig',
				'geschieden',
				'unterschreiben',
				'Kilo',
				'Gramm',
				'Liter',
				'Meter',
				'Grad',
				'viel',
				'wenig',
				'alle',
				'jeder',
				'kein',
				'ein bisschen',
				'tausend',
				'Million',
				'Euro',
				'Cent'
			]
		],
		[
			'A1',
			[
				'Farbe',
				'Größe',
				'Bluse',
				'T-Shirt',
				'Anzug',
				'Wort',
				'Text',
				'Papier',
				'Bleistift',
				'Kindergarten',
				'studieren',
				'Land',
				'Großbritannien',
				'Türkei',
				'USA',
				'Europa',
				'Herr',
				'Dame',
				'Anfang',
				'Ende',
				'Anruf',
				'Radio',
				'natürlich',
				'genau',
				'S-Bahn',
				'U-Bahn',
				'Baby',
				'Großeltern'
			]
		],
		[
			'A1',
			[
				'Wurst',
				'Schinken',
				'Birne',
				'Banane',
				'Eis',
				'Öl',
				'Pizza',
				'Schokolade',
				'Zahn',
				'Hals',
				'Knie',
				'Gesicht',
				'fernsehen',
				'aussehen',
				'kennenlernen',
				'holen',
				'tun',
				'rauchen',
				'frei',
				'fertig'
			]
		],
		[
			'A2',
			[
				'Tier',
				'Seite',
				'Beispiel',
				'Gruppe',
				'sich anmelden',
				'Kleidung',
				'Licht',
				'Information',
				'Anzeige',
				'Eintritt',
				'Pass',
				'Werkstatt',
				'mitbringen',
				'mitnehmen',
				'planen',
				'wünschen',
				'hoffen',
				'duschen',
				'wechseln',
				'reparieren',
				'funktionieren',
				'wandern',
				'lachen',
				'untersuchen'
			]
		],
		[
			'A2',
			[
				'offen',
				'geschlossen',
				'besetzt',
				'günstig',
				'kostenlos',
				'hoch',
				'stark',
				'schwach',
				'toll',
				'bequem',
				'böse',
				'sympathisch',
				'selten',
				'meistens',
				'sofort',
				'früher',
				'übermorgen',
				'sonst',
				'draußen',
				'zurück',
				'überall'
			]
		],
		[
			'B1',
			[
				'Thema',
				'Regel',
				'Situation',
				'Ereignis',
				'Schaden',
				'Lebensmittel',
				'Produkt',
				'Reklamation',
				'Ermäßigung',
				'Projekt',
				'Kontakt',
				'Panne',
				'Überweisung',
				'Bescheinigung',
				'Beratung',
				'Geburt',
				'Tod',
				'Jugendliche',
				'Erwachsene',
				'Rentner'
			]
		],
		[
			'B1',
			[
				'überlegen',
				'einverstanden',
				'besprechen',
				'versprechen',
				'informieren',
				'bestätigen',
				'reagieren',
				'überraschen',
				'verlassen',
				'schaffen',
				'aufpassen',
				'merken',
				'ausleihen',
				'verpassen',
				'lügen',
				'gemeinsam',
				'dringend',
				'schriftlich',
				'mündlich',
				'verantwortlich',
				'vernünftig',
				'schlimm',
				'nämlich',
				'kaum'
			]
		],
		[
			'B2',
			[
				'Herausforderung',
				'Maßnahme',
				'Zusammenhang',
				'Gelegenheit',
				'Zustand',
				'Gegenteil',
				'Unternehmen',
				'Leistung',
				'vereinbaren',
				'Kompromiss',
				'Standpunkt',
				'Bildung',
				'Umweltschutz',
				'nachhaltig',
				'erneuerbar',
				'effizient',
				'vermuten',
				'erkennen',
				'sinken',
				'dennoch',
				'andererseits'
			]
		]
	];

	it.each(CORE_WORDS)('has the %s core words, group %#', (level, lemmas) => {
		const found = content.decks
			.filter((deck) => deck.level === level)
			.flatMap((deck) => deck.words)
			.map((word) => word.lemma);

		expect(lemmas.filter((lemma) => !found.includes(lemma))).toEqual([]);
	});

	// A click shows one definition, which has to fit the sentence it is clicked in.
	it.each<[Level, string, string]>([
		['A1', 'aussehen', 'siehst'],
		['B1', 'einverstanden', 'damit'],
		['B1', 'Thema', 'interessantes'],
		['B2', 'Umweltschutz', 'geht']
	])('keeps the %s %s example free of %s', (level, lemma, word) => {
		const card = content.decks
			.filter((deck) => deck.level === level)
			.flatMap((deck) => deck.words)
			.find((w) => w.lemma === lemma);

		expect(card?.example.de).not.toContain(word);
	});

	// A glossary entry wins over the noun's own card, so it has to name the noun too.
	it.each([
		['dusche', 'die Dusche'],
		['wünsche', 'Wunsch']
	])('keeps the noun in the definition of %s', (form, noun) => {
		const entry = content.glossary?.find((e) => e.form === form);

		expect(entry?.base).toContain(noun);
	});

	// A meaning takes no article for its noun; only an article word can itself mean "of the".
	it('starts a sense with "of the" or "of a" only for an article word', () => {
		const forms = content.glossary
			?.filter((entry) => /(^|[;,] )of (the|a|an)\b/.test(entry.meaning))
			.map((entry) => entry.form)
			.sort();

		expect(forms).toEqual(['der', 'des', 'eines', 'vom']);
	});

	it('asks for the waiter and the waitress on separate cards', () => {
		expect(typedOutcome('A1', 'restaurant', 'kellner', 'die Kellnerin')).toBe('wrong');
		expect(typedOutcome('A1', 'restaurant', 'kellnerin', 'die Kellnerin')).toBe('correct');
	});

	it('asks for a relative pronoun as a form of der, die or das, as welcher is not accepted', () => {
		const offenders = content.grammar
			.flatMap((p) => p.items)
			.filter((item) => item.type !== 'order' && item.sentence.includes('(relative pronoun)'))
			.map((item) => item.id);

		expect(offenders).toEqual([]);
	});

	it.each(['aufgrund', 'auf Grund'])('accepts %s for because of the cold', (answer) => {
		const item = content.grammar
			.flatMap((p) => p.items)
			.find((i) => i.id === 'genitive-prepositions-wegen-kaelte');

		expect(item?.type === 'typed' && item.accepted).toContain(answer);
	});

	it('keeps the past form out of the B1 strong-verbs glosses, so the en-de card does not give it away', () => {
		const deck = content.decks.find((d) => d.level === 'B1' && d.topic === 'strong-verbs');
		const offenders = (deck?.words ?? []).filter((w) => w.gloss.includes('(')).map((w) => w.id);

		expect(deck?.words.length).toBeGreaterThan(0);
		expect(offenders).toEqual([]);
	});

	// Items whose gap is a determiner turn on the gender of the noun beside it.
	const DETERMINERS = new Set(
		(
			'der die das dem den des ein eine einen einem einer eines kein keine keinen keinem keiner ' +
			'mein meine meinen meinem meiner dein deine deinen deinem deiner sein seine seinen seinem ' +
			'seiner ihr ihre ihren ihrem ihrer unser unsere unseren unserem unserer euer eure euren ' +
			'eurem eurer zur zum im am ins beim vom'
		).split(' ')
	);
	// The usual error there is the preposition or the owner, not the noun's gender.
	const EXEMPT_FROM_NOUN = new Set([
		'time-prepositions-im',
		'time-prepositions-am',
		'time-prepositions-freitag',
		'time-prepositions-sommer',
		'prepositions-direction-schwimmbad',
		'possessives-seine',
		'possessives-ihr'
	]);
	const DETERMINER_ITEMS: [string, number][] = [
		['A1', 39],
		['A2', 23],
		['B1', 26],
		['B2', 5]
	];

	it.each(DETERMINER_ITEMS)('names the noun of every %s determiner gap', (level, count) => {
		const determinerItems = content.grammar
			.filter((p) => p.level === level)
			.flatMap((p) => p.items)
			.filter((item) => item.type !== 'order')
			.filter((item) => item.accepted.some((answer) => DETERMINERS.has(answer.toLowerCase())));

		expect(determinerItems).toHaveLength(count);
		expect(
			determinerItems
				.filter((item) => !EXEMPT_FROM_NOUN.has(item.id) && !item.noun)
				.map((item) => item.id)
		).toEqual([]);
	});

	it('accepts both genitive forms of Kind', () => {
		const item = content.grammar
			.flatMap((point) => point.items)
			.find((i) => i.id === 'genitive-articles-kind');
		expect(item?.type !== 'order' && item?.accepted).toEqual(['des Kindes', 'des Kinds']);
	});

	it.each(content.grammar.map((point) => point.id))('has at least 8 items in %s', (id) => {
		expect(content.grammar.find((p) => p.id === id)?.items.length).toBeGreaterThanOrEqual(8);
	});

	it('gives no sentence twice within a grammar point', () => {
		const completed = (item: (typeof content.grammar)[number]['items'][number]) =>
			item.type === 'order'
				? item.translation
				: item.sentence.replace(/\s*\([^()]*\)$/, '').replace('___', item.accepted[0] ?? '');

		const repeats = content.grammar.flatMap((p) => {
			const sentences = p.items.map(completed);
			return p.items.filter((_, i) => sentences.indexOf(sentences[i]!) !== i).map((i) => i.id);
		});

		expect(repeats).toEqual([]);
	});

	it('keeps language names out of the nouns, so the gender drill skips them', () => {
		const languages = ['englisch', 'deutsch-sprache', 'franzoesisch', 'spanisch', 'italienisch'];
		const words = content.decks.flatMap((d) => d.words).filter((w) => languages.includes(w.id));

		expect(words.map((w) => w.id).sort()).toEqual([...languages].sort());
		for (const word of words) {
			expect(word.pos).toBe('other');
			expect(word.article).toBeUndefined();
		}
	});

	const ORDER_POINTS = [
		'verb-second',
		'separable-verbs',
		'weil-clauses',
		'dass-clauses',
		'two-part-connectors'
	];

	it.each(ORDER_POINTS)('asks for a built sentence as items 2, 4 and 6 of %s', (id) => {
		const items = content.grammar.find((p) => p.id === id)?.items ?? [];

		expect([1, 3, 5].map((i) => items[i]?.type)).toEqual(['order', 'order', 'order']);
	});

	it('has an A1 deck with a word and an A1 grammar point', () => {
		expect(content.decks.some((d) => d.level === 'A1' && d.words.length > 0)).toBe(true);
		expect(content.grammar.some((p) => p.level === 'A1' && p.items.length > 0)).toBe(true);
	});
});

/** The irregular verbs, which are the ones with forms to drill. */
const VERBS_WITH_FORMS = {
	A1: [
		'essen',
		'trinken',
		'lesen',
		'singen',
		'gehen',
		'fahren',
		'kommen',
		'fliegen',
		'laufen',
		'rennen',
		'ankommen',
		'abfahren',
		'zurueckkommen',
		'sehen',
		'schreiben',
		'sprechen',
		'heissen',
		'wissen',
		'verstehen',
		'sein',
		'haben',
		'nehmen',
		'schlafen',
		'muessen',
		'moegen',
		'koennen',
		'anrufen',
		'aufstehen',
		'unterschreiben',
		'fernsehen',
		'aussehen',
		'tun'
	],
	A2: [
		'rufen',
		'bitten',
		'einladen',
		'vorschlagen',
		'abbiegen',
		'abheben',
		'vergessen',
		'verlieren',
		'beginnen',
		'schliessen',
		'bringen',
		'denken',
		'geben',
		'finden',
		'bleiben',
		'kennen',
		'helfen',
		'treffen',
		'tragen',
		'lassen',
		'gewinnen',
		'bekommen',
		'duerfen',
		'wollen',
		'sollen',
		'werden',
		'stehen',
		'liegen',
		'sitzen',
		'haengen',
		'schwimmen',
		'anfangen',
		'einsteigen',
		'aussteigen',
		'umziehen',
		'umsteigen',
		'gefallen',
		'wehtun',
		'sich-waschen',
		'sich-anziehen',
		'mitbringen',
		'mitnehmen'
	],
	B1: [
		'braten',
		'backen',
		'schneiden',
		'herunterladen',
		'beschreiben',
		'vergleichen',
		'verbinden',
		'erfinden',
		'ziehen',
		'entstehen',
		'anbieten',
		'halten',
		'steigen',
		'geniessen',
		'abschliessen',
		'aufgeben',
		'vorhaben',
		'stattfinden',
		'ausgeben',
		'zurueckgeben',
		'nachdenken',
		'verschieben',
		'sich-bewerben',
		'sich-unterhalten',
		'sich-streiten',
		'sich-entscheiden',
		'teilnehmen-an',
		'bestehen-aus',
		'vermeiden',
		'empfehlen',
		'verbieten',
		'leihen',
		'zunehmen',
		'abnehmen',
		'wachsen',
		'sterben',
		'gelingen',
		'besprechen',
		'versprechen',
		'verlassen',
		'ausleihen',
		'luegen'
	],
	B2: [
		'einwenden',
		'vorangehen',
		'abhaengen-von',
		'hinweisen-auf',
		'sich-beziehen-auf',
		'leiden-unter',
		'sich-ergeben',
		'verschreiben',
		'erschliessen',
		'entlassen',
		'anerkennen',
		'unterlassen',
		'uebernehmen',
		'vorsehen',
		'hervorrufen',
		'sich-benehmen',
		'nachgeben',
		'antreten',
		'abreissen',
		'ueberwiegen',
		'entsprechen',
		'sich-unterscheiden',
		'nachweisen',
		'beweisen',
		'erkennen',
		'sinken'
	]
};

describe('verb forms', () => {
	it.each(Object.entries(VERBS_WITH_FORMS))('%s gives forms to its listed verbs', (level, ids) => {
		const withForms = loadContentDir(seedDir)
			.content.decks.filter((deck) => deck.level === level)
			.flatMap((deck) => deck.words)
			.filter((word) => word.forms)
			.map((word) => word.id);

		expect(withForms.sort()).toEqual([...ids].sort());
	});
});
