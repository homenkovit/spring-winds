// Queue rules as pure functions: no audio, no DOM, so they can be tested on their own.

export interface Queue {
	/** Track ids in their natural order, kept to undo a shuffle. */
	source: string[];
	/** Track ids in playback order. */
	order: string[];
	index: number;
	/** Set when the queue is one release, so playback can go on to the next one. */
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

/** Turns shuffle on or off without changing the current track. */
export function setShuffled(queue: Queue, shuffled: boolean, random?: () => number): Queue {
	return createQueue(queue.source, {
		startId: queue.order[queue.index],
		shuffled,
		release: queue.release,
		random,
	});
}

/** Returns null when the queue is over. */
export function advance(queue: Queue, wrap: boolean): Queue | null {
	if (queue.index + 1 < queue.order.length) return { ...queue, index: queue.index + 1 };
	return wrap ? { ...queue, index: 0 } : null;
}

export function stepBack(queue: Queue): Queue | null {
	return queue.index > 0 ? { ...queue, index: queue.index - 1 } : null;
}

function shuffle(ids: string[], random: () => number): string[] {
	const result = [...ids];
	for (let i = result.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[result[i], result[j]] = [result[j], result[i]];
	}
	return result;
}
