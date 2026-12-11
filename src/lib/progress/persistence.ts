export type PersistenceStatus = 'granted' | 'denied' | 'unsupported';

export async function requestPersistence(
	storage: StorageManager | undefined
): Promise<PersistenceStatus> {
	if (!storage) return 'unsupported';
	try {
		if (await storage.persisted()) return 'granted';
		return (await storage.persist()) ? 'granted' : 'denied';
	} catch {
		return 'denied';
	}
}
