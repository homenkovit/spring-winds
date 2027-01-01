export interface Queue {
	/** Track ids in their natural order, kept to undo a shuffle. */
	source: string[];
	order: string[];
	index: number;
	release?: string;
}

export interface QueueOptions {
	startId?: string;
	shuffled?: boolean;
	release?: string;
	random?: () => number;
}

export function createQueue(source: string[], options: QueueOptions = {}): Queue {
	const { startId, shuffled = false, release, random = Math.random } = options;

	if (!shuffled) {
		const index = startId === undefined ? 0 : Math.max(0, source.indexOf(startId));
		return { source, order: source, index, release };
	}

	const hasStart = startId !== undefined && source.includes(startId);
	const rest = shuffle(hasStart ? source.filter((id) => id !== startId) : source, random);
	return { source, order: hasStart ? [startId, ...rest] : rest, index: 0, release };
}

export function setShuffled(queue: Queue, shuffled: boolean): Queue {
	return createQueue(queue.source, {
		startId: queue.order[queue.index],
		shuffled,
		release: queue.release,
	});
}

export function advance(queue: Queue, wrap: boolean): Queue | null {
	if (queue.index + 1 < queue.order.length) return { ...queue, index: queue.index + 1 };
	return wrap ? { ...queue, index: 0 } : null;
}

export function stepBack(queue: Queue): Queue | null {
	return queue.index > 0 ? { ...queue, index: queue.index - 1 } : null;
}

/** Steps over what cannot play now. */
export function stepUntil(
	queue: Queue,
	step: (queue: Queue) => Queue | null,
	canPlay: (id: string) => boolean,
): Queue | null {
	let next = step(queue);
	for (let left = queue.order.length; next && left > 0; left--) {
		if (canPlay(next.order[next.index])) return next;
		next = step(next);
	}
	return null;
}

export function keepTracks(queue: Queue, exists: (id: string) => boolean): Queue | null {
	const current = queue.order[queue.index];
	if (current === undefined || !exists(current)) return null;
	const order = queue.order.filter(exists);
	return { ...queue, source: queue.source.filter(exists), order, index: order.indexOf(current) };
}

function shuffle(ids: string[], random: () => number): string[] {
	const result = [...ids];
	for (let i = result.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[result[i], result[j]] = [result[j], result[i]];
	}
	return result;
}
