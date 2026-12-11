const REMINDER_INTERVAL_MS = 14 * 24 * 60 * 60 * 1000;

export function exportReminderDue(state: {
	now: number;
	lastExportAt: number | null;
	hasProgress: boolean;
}): boolean {
	if (!state.hasProgress) return false;
	return state.lastExportAt === null || state.now - state.lastExportAt >= REMINDER_INTERVAL_MS;
}
