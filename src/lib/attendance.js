export const STATUS = {
	safe: { label: 'Safe', icon: 'shield' },
	warning: { label: 'Warning', icon: 'alert' },
	critical: { label: 'Critical', icon: 'alert' },
	none: { label: 'No data', icon: 'dot' },
};

export function pctOf(total, attended) {
	if (total <= 0) return null;
	return (attended / total) * 100;
}

export function statusOf(subject) {
	if (!subject.total) return 'none';
	const pct = (subject.attended / subject.total) * 100;
	if (pct < subject.required) return 'critical';
	if (pct >= subject.required + 5) return 'safe';
	return 'warning';
}

export function classesNeeded(subject) {
	if (!subject.total) return null;
	const pct = (subject.attended / subject.total) * 100;
	if (pct >= subject.required) return null;
	if (subject.required >= 100) return { impossible: true };
	const n = Math.ceil((subject.required * subject.total - 100 * subject.attended) / (100 - subject.required));
	return n <= 0 ? null : n;
}

export function safeBunks(subject) {
	if (!subject.total) return null;
	const pct = (subject.attended / subject.total) * 100;
	if (pct < subject.required) return null;
	if (subject.required <= 0) return Infinity;
	return Math.floor((100 * subject.attended - subject.required * subject.total) / subject.required);
}

export function insightOf(subject) {
	if (!subject.total) {
		return {
			kind: 'none',
			title: 'Just getting started',
			body: 'No classes recorded yet — tap +Attended or +Missed after your next class.',
		};
	}

	const pct = (subject.attended / subject.total) * 100;
	const required = subject.required;
	const status = statusOf(subject);

	if (status === 'critical') {
		const needed = classesNeeded(subject);
		if (needed && needed.impossible) {
			return {
				kind: 'critical',
				title: '100% is locked out',
				body: `You're at ${Math.round(pct)}% — below the required 100%. You can't miss another class, and reaching 100% is only still possible if you've never missed one.`,
			};
		}
		return {
			kind: 'critical',
			title: `${needed} needed`,
			body: `You're at ${Math.round(pct)}% — below the required ${required}%. Attend the next ${needed} classes without missing to reach ${required}%.`,
		};
	}

	if (status === 'warning') {
		if (pct === required) {
			return {
				kind: 'warning',
				title: 'Right on the line',
				body: `You're exactly at the required ${required}%. Miss one more class and you dip below — attend the next class to build a buffer.`,
			};
		}
		const bunk = safeBunks(subject);
		if (bunk === null || bunk <= 0) {
			return {
				kind: 'warning',
				title: 'Thin cushion',
				body: `You're just above the required ${required}% — attend the next class before you bunk.`,
			};
		}
		return {
			kind: 'warning',
			title: 'Thin cushion',
			body: `You're above the required ${required}% — you can miss ${bunk} more class${bunk === 1 ? '' : 'es'} and stay at or above it.`,
		};
	}

	if (status === 'safe') {
		const bunk = safeBunks(subject);
		if (bunk === Infinity) {
			return {
				kind: 'safe',
				title: 'Unlimited bunks',
				body: `Required attendance is 0% — bunk as much as you like, you're always safe.`,
			};
		}
		if (bunk === null || bunk <= 0) {
			return {
				kind: 'safe',
				title: "You're safe",
				body: `You're comfortably above the required ${required}% — attend the next class to keep your bunk buffer open.`,
			};
		}
		return {
			kind: 'safe',
			title: "You're safe",
			body: `You can miss ${bunk} more class${bunk === 1 ? '' : 'es'} and still stay at or above the required ${required}%.`,
		};
	}

	return {
		kind: 'none',
		title: 'No data',
		body: 'No classes recorded for this subject yet.',
	};
}

export function overallOf(subjects) {
	let total = 0;
	let attended = 0;
	const counts = { safe: 0, warning: 0, critical: 0, none: 0 };
	for (const s of subjects) {
		total += s.total || 0;
		attended += s.attended || 0;
		counts[statusOf(s)] += 1;
	}
	const missed = total - attended;
	return {
		total,
		attended,
		missed,
		counts,
		pct: pctOf(total, attended),
	};
}

export function validSubject(data) {
	const total = Number(data.total);
	const attended = Number(data.attended);
	const required = Number(data.required);
	if (!data.name || !String(data.name).trim()) return 'Subject name is required.';
	if (!Number.isInteger(required) || required < 0 || required > 100) return 'Required attendance must be between 0 and 100.';
	if (!Number.isInteger(total) || total < 0) return 'Total classes must be a whole number, 0 or more.';
	if (!Number.isInteger(attended) || attended < 0) return 'Classes attended must be a whole number, 0 or more.';
	if (attended > total) return 'Attended classes can\'t be more than total classes.';
	return null;
}

export function dayCounts(entry) {
	const present = entry?.present || 0;
	const absent = entry?.absent || 0;
	return { present, absent, total: present + absent };
}

export function monthSummaryOf(records, monthKey) {
	let present = 0;
	let absent = 0;
	let days = 0;
	for (const [key, day] of Object.entries(records || {})) {
		if (!key.startsWith(monthKey)) continue;
		days += 1;
		for (const entry of Object.values(day || {})) {
			const c = dayCounts(entry);
			present += c.present;
			absent += c.absent;
		}
	}
	const total = present + absent;
	return { present, absent, total, days, pct: total > 0 ? (present / total) * 100 : null };
}

export function recordsSummaryOf(records, subjectId = null) {
	let present = 0;
	let absent = 0;
	let days = 0;
	for (const day of Object.values(records || {})) {
		let inDay = false;
		for (const [id, entry] of Object.entries(day || {})) {
			if (subjectId && id !== subjectId) continue;
			const c = dayCounts(entry);
			present += c.present;
			absent += c.absent;
			inDay = true;
		}
		if (inDay) days += 1;
	}
	const total = present + absent;
	return { present, absent, total, days, pct: total > 0 ? (present / total) * 100 : null };
}