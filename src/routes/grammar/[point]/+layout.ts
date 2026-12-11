import { error } from '@sveltejs/kit';
import content from 'virtual:content';
import { findPoint } from '#lib/grammar/points.ts';
import type { LayoutLoad } from './$types';

export const load: LayoutLoad = ({ params }) => {
	const point = findPoint(content, params.point);
	if (!point) error(404);
	return { point };
};
