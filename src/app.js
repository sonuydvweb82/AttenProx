import { store, DEFAULT_SETTINGS } from './lib/store.js';
import {
	STATUS,
	pctOf,
	statusOf,
	insightOf,
	overallOf,
	validSubject,
	dayCounts,
	monthSummaryOf,
	recordsSummaryOf,
} from './lib/attendance.js';

const $ = (sel) => document.querySelector(sel);

const ICONS = {
	grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
	book: '<path d="M2 4h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z"/>',
	gear: '<line x1="4" y1="6" x2="20" y2="6"/><circle cx="9" cy="6" r="2.4"/><line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="2.4"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="9" cy="18" r="2.4"/>',
	add: '<path d="M12 5v14M5 12h14"/>',
	search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
	sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
	moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
	pencil: '<path d="M17 3l4 4L8 20l-5 1 1-5z"/><path d="m15 5 4 4"/>',
	trash: '<path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
	shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
	alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
	check: '<circle cx="12" cy="12" r="10"/><path d="m8.5 12 2.5 2.5 5-5.5"/>',
	calCheck: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="m9 16 2 2 4-4"/>',
	calMiss: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="m9.5 15.5 5 5M14.5 15.5l-5 5"/>',
	calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
	clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
	chevL: '<path d="m15 18-6-6 6-6"/>',
	chevR: '<path d="m9 18 6-6-6-6"/>',
	user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
	hash: '<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',
	zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
	percent: '<line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
	database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.7-4 3-9 3s-9-1.3-9-3"/><path d="M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5"/>',
	dot: '<circle cx="12" cy="12" r="4.5"/>',
	info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
};

function icon(name, cls = 'ic') {
	return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

function iconStatus(status) {
	if (status === 'safe') return icon('shield');
	if (status === 'critical') return icon('alert');
	if (status === 'warning') return icon('alert');
	return icon('dot');
}

function esc(value) {
	return String(value ?? '')
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#39;');
}

const RING_C = 276.46;

let subjects = [];
let settings = { ...DEFAULT_SETTINGS };
let view = { query: '', filter: 'all', sort: 'recent' };
let records = {};
let calView = { year: new Date().getFullYear(), month: new Date().getMonth(), selected: null };
let calSel = {};
let histSubject = 'all';

function currentRoute() {
	const h = location.hash.replace(/^#\/?/, '') || 'dashboard';
	return ['dashboard', 'subjects', 'calendar', 'history', 'settings'].includes(h) ? h : 'dashboard';
}

function persistSubjects() {
	store.saveSubjects(subjects);
}

function setNavActive() {
	const route = currentRoute();
	document.querySelectorAll('[data-nav]').forEach((el) => {
		el.classList.toggle('active', el.dataset.nav === route);
	});
}

function updateThemeButton() {
	const dark = store.getTheme() === 'dark';
	$('#theme-toggle').innerHTML = dark ? icon('sun') : icon('moon');
	$('#theme-toggle').setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
}

function toggleTheme() {
	store.setTheme(store.getTheme() === 'dark' ? 'light' : 'dark');
	updateThemeButton();
	document.dispatchEvent(new CustomEvent('attenprox:theme-change'));
}

function render() {
	setNavActive();
	const route = currentRoute();
	const main = $('#main');
	if (route === 'subjects') main.innerHTML = renderSubjects();
	else if (route === 'calendar') main.innerHTML = renderCalendar();
	else if (route === 'history') main.innerHTML = renderHistory();
	else if (route === 'settings') main.innerHTML = renderSettings();
	else main.innerHTML = renderDashboard();
	afterRender();
}

function afterRender() {
	requestAnimationFrame(() => {
		document.querySelectorAll('[data-width]').forEach((el) => {
			el.style.width = el.dataset.width;
		});
		document.querySelectorAll('[data-ring]').forEach((el) => {
			el.style.strokeDashoffset = el.dataset.ring;
		});
	});
}

function fmtPct(pct) {
	return pct === null ? '–' : `${Math.round(pct)}%`;
}

function barColor(status) {
	if (status === 'safe') return 'var(--success)';
	if (status === 'warning') return 'var(--warning)';
	if (status === 'critical') return 'var(--critical)';
	return 'var(--accent)';
}

function subjectCard(sub) {
	const status = statusOf(sub);
	const pct = pctOf(sub.total, sub.attended);
	const missed = sub.total - sub.attended;
	const meta = STATUS[status];
	const insight = insightOf(sub);
	const barStyle = `background:${barColor(status)}`;
	const barWidth = pct === null ? 0 : Math.max(0, Math.min(100, pct));

	let head = '';
	if (sub.code) head += `<span>${icon('hash')}${esc(sub.code)}</span>`;
	if (sub.teacher) head += `<span>${icon('user')}${esc(sub.teacher)}</span>`;

	return `
<article class="subject-card card-${status}" data-subject="${sub.id}">
	<div class="card-top">
		<div class="card-title">
			<h3>${esc(sub.name)}</h3>
			<div class="card-meta">${head || '<span>No extra details</span>'}</div>
		</div>
		<div class="card-actions">
			<button class="icon-btn mini" type="button" data-action="edit" data-id="${sub.id}" aria-label="Edit ${esc(sub.name)}">${icon('pencil')}</button>
			<button class="icon-btn mini" type="button" data-action="del" data-id="${sub.id}" aria-label="Delete ${esc(sub.name)}">${icon('trash')}</button>
		</div>
	</div>

	<div class="pct-row">
		<div class="pct-big">${pct === null ? '<span class="dash">—</span>' : `${Math.round(pct)}<small>%</small>`}</div>
		<span class="pill pill-${status}">${iconStatus(status)}<span>${meta.label}</span></span>
	</div>

	<div class="bar" role="img" aria-label="Attendance ${fmtPct(pct)} of required ${sub.required}%">
		<div class="bar-fill" data-width="${barWidth}%" style="${barStyle}"></div>
		${sub.required < 100 ? `<div class="bar-marker" style="left:${sub.required}%" title="Required ${sub.required}%"></div>` : ''}
	</div>
	<div class="bar-labels">
		<span>${fmtPct(pct)}</span>
		<span>Required ${sub.required}%</span>
	</div>

	<div class="stats-grid">
		<div class="stat-mini attended"><b>${sub.attended}</b><span>Attended</span></div>
		<div class="stat-mini missed"><b>${missed}</b><span>Missed</span></div>
		<div class="stat-mini"><b>${sub.total}</b><span>Total</span></div>
		<div class="stat-mini"><b>${sub.required}%</b><span>Req</span></div>
	</div>

	<div class="insight insight-${insight.kind}">${iconStatus(insight.kind)}<div><b>${esc(insight.title)}</b>${esc(insight.body)}</div></div>

	<div class="card-bottom">
		<div class="quick-row">
			<button class="quick-btn quick-attend" type="button" data-action="inc-attended" data-id="${sub.id}">${icon('calCheck')}Attended</button>
			<button class="quick-btn quick-miss" type="button" data-action="inc-missed" data-id="${sub.id}">${icon('calMiss')}Missed</button>
		</div>
	</div>
</article>`;
}

function emptyArt() {
	return `<svg class="empty-art" viewBox="0 0 150 130" fill="none" aria-hidden="true">
		<defs>
			<linearGradient id="art-grad" x1="0" y1="0" x2="1" y2="1">
				<stop offset="0" stop-color="#6d5df6"/>
				<stop offset="0.55" stop-color="#a855f7"/>
				<stop offset="1" stop-color="#ec4899"/>
			</linearGradient>
		</defs>
		<rect x="22" y="16" width="106" height="98" rx="18" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="2"/>
		<rect x="22" y="16" width="106" height="98" rx="18" fill="url(#art-grad)" opacity="0.08"/>
		<rect x="40" y="36" width="70" height="10" rx="5" fill="var(--border-strong)"/>
		<rect x="40" y="58" width="58" height="10" rx="5" fill="var(--border-strong)" opacity="0.7"/>
		<rect x="40" y="80" width="46" height="10" rx="5" fill="url(#art-grad)" opacity="0.9"/>
		<circle cx="120" cy="30" r="7" fill="url(#art-grad)"/>
		<circle cx="30" cy="104" r="5" fill="#a855f7" opacity="0.6"/>
		<path d="M120 30l2.4 4.8 5 1-3.6 3.9.8 5.1-4.6-2.4-4.6 2.4.8-5.1-3.6-3.9 5-1z" fill="#ec4899" opacity="0.9"/>
	</svg>`;
}

function emptyState(title, body, withCta = true, ctaLabel = '+ Add Subject', ctaAction = 'add') {
	return `
<div class="empty">
	${emptyArt()}
	<h3>${esc(title)}</h3>
	<p>${esc(body)}</p>
	${withCta ? `<button class="btn btn-primary" type="button" data-action="${ctaAction}">${icon(ctaAction === 'go-cal' ? 'calendar' : 'add')}${esc(ctaLabel)}</button>` : ''}
</div>`;
}

function overviewRing(total, pct) {
	const offset = total === 0 ? RING_C : RING_C * (1 - pct / 100);
	const display = pct === null ? '–' : Math.round(pct);
	return `
<div class="ring-box">
	<svg class="ring" viewBox="0 0 120 120" role="img" aria-label="Overall attendance ${fmtPct(pct)}">
		<circle class="bg-circle" cx="60" cy="60" r="44"/>
		<circle class="fg-circle" id="overall-ring" cx="60" cy="60" r="44" data-ring="${offset}"/>
	</svg>
	<div class="ring-num"><div><b>${display}</b><br><span>${pct === null ? 'no data' : 'attendance'}</span></div></div>
</div>`;
}

function renderDashboard() {
	const overall = overallOf(subjects);

	if (subjects.length === 0) {
		return `
<section class="app-view hero">
	<span class="hero-eyebrow">${icon('zap')}Attendance, but make it simple</span>
	<h1>Your attendance.<br/><span class="grad-text">Your control.</span></h1>
	<p class="sub">Add your subjects once, then tap <b>Attended</b> or <b>Missed</b> after every class. Attenprox does the math and tells you exactly how safe you are.</p>
</section>
<section class="app-view" style="margin-top:26px">
	${emptyState('No subjects yet!', 'Add your first subject and start tracking your attendance like a pro.', true)}
</section>
<div class="tips">
	<span class="tip">${icon('add')}Add your subjects once</span>
	<span class="tip">${icon('calCheck')}Tap Attended after each class</span>
	<span class="tip">${icon('shield')}Know your bunk budget instantly</span>
</div>`;
	}

	const attention = subjects
		.filter((s) => ['critical', 'warning'].includes(statusOf(s)))
		.sort((a, b) => {
			const sa = statusOf(a) === 'critical' ? 0 : 1;
			const sb = statusOf(b) === 'critical' ? 0 : 1;
			return sa - sb || pctOf(a.total, a.attended) - pctOf(b.total, b.attended);
		});
	const safe = subjects.filter((s) => statusOf(s) === 'safe');
	const none = subjects.filter((s) => statusOf(s) === 'none');
	const criticalCount = overall.counts.critical;

	return `
<section class="app-view hero">
	<span class="hero-eyebrow">${icon('zap')}Attendance, but make it simple</span>
	<h1>Your attendance. <span class="grad-text">Your control.</span></h1>
	<p class="sub">Here's where you stand across all ${subjects.length} subject${subjects.length === 1 ? '' : 's'}.</p>
</section>

<section class="app-view overview-grid">
	<div class="stat-card overall-card">
		<div class="stat-label">${icon('shield')}Overall attendance</div>
		<div class="overall-wrap">
			${overviewRing(overall.total, overall.pct)}
		</div>
		${
			overall.total === 0
				? '<div class="stat-hint">No classes recorded yet</div>'
				: `<div class="stat-hint">${overall.attended} of ${overall.total} classes attended</div>`
		}
	</div>
	<div class="stat-card">
		<div class="stat-label">${icon('calCheck')}Attended</div>
		<div class="stat-value">${overall.attended}</div>
		<div class="stat-hint">classes attended</div>
	</div>
	<div class="stat-card">
		<div class="stat-label">${icon('calMiss')}Missed</div>
		<div class="stat-value">${overall.missed}</div>
		<div class="stat-hint">classes missed</div>
	</div>
	<div class="stat-card">
		<div class="stat-label">${icon('book')}Total classes</div>
		<div class="stat-value">${overall.total}</div>
		<div class="stat-hint">across all subjects</div>
	</div>
</section>

${
	attention.length > 0
		? `
<section class="app-view">
	<div class="section-title">
		<h2>${criticalCount > 0 ? '⚠️ Needs your attention' : 'Watch out'}</h2>
		<span class="count-pill">${attention.length} subject${attention.length === 1 ? '' : 's'}</span>
	</div>
	<div class="subjects-grid">${attention.map((s) => subjectCard(s)).join('')}</div>
</section>`
		: ''
}

${
	safe.length > 0
		? `
<section class="app-view">
	<div class="section-title">
		<h2>🎉 Looking good</h2>
		<span class="count-pill">${safe.length} subject${safe.length === 1 ? '' : 's'}</span>
	</div>
	<div class="subjects-grid">${safe.map((s) => subjectCard(s)).join('')}</div>
</section>`
		: ''
}

${
	none.length > 0
		? `
<section class="app-view">
	<div class="section-title">
		<h2>Just getting started</h2>
		<span class="count-pill">${none.length} subject${none.length === 1 ? '' : 's'}</span>
	</div>
	<div class="subjects-grid">${none.map((s) => subjectCard(s)).join('')}</div>
</section>`
		: ''
}`;
}

function filteredSubjects() {
	let list = [...subjects];
	if (view.filter !== 'all') {
		list = list.filter((s) => statusOf(s) === view.filter);
	}
	if (view.query.trim()) {
		const q = view.query.trim().toLowerCase();
		list = list.filter((s) =>
			`${s.name} ${s.code} ${s.teacher}`.toLowerCase().includes(q),
		);
	}
	const sort = view.sort;
	list.sort((a, b) => {
		if (sort === 'name') return a.name.localeCompare(b.name);
		if (sort === 'name-desc') return b.name.localeCompare(a.name);
		if (sort === 'pct-asc') return (pctOf(a.total, a.attended) ?? -1) - (pctOf(b.total, b.attended) ?? -1);
		if (sort === 'pct-desc') return (pctOf(b.total, b.attended) ?? 1e5) - (pctOf(a.total, a.attended) ?? 1e5);
		if (sort === 'missed-desc') return b.total - b.attended - (a.total - a.attended);
		return (b.createdAt || 0) - (a.createdAt || 0);
	});
	return list;
}

function renderSubjects() {
	const overall = overallOf(subjects);
	const filters = ['all', 'safe', 'warning', 'critical'];
	const counts = {
		all: subjects.length,
		safe: overall.counts.safe,
		warning: overall.counts.warning,
		critical: overall.counts.critical,
	};
	const list = filteredSubjects();

	const chips = filters
		.map(
			(f) => `
<button class="chip ${view.filter === f ? 'active' : ''}" type="button" data-action="filter" data-filter="${f}">
	${f === 'all' ? 'All' : STATUS[f].label}<span class="n">${counts[f]}</span>
</button>`,
		)
		.join('');

	let body;
	if (subjects.length === 0) {
		body = emptyState('No subjects yet!', 'Add your first subject and start tracking your attendance.', true);
	} else if (list.length === 0) {
		body = emptyState('No subjects match', 'Try a different search or filter.', false);
	} else {
		body = `<div class="subjects-grid">${list.map((s) => subjectCard(s)).join('')}</div>`;
	}

	return `
<section class="app-view hero">
	<div class="section-title" style="margin:0">
		<h1 style="font-size:clamp(24px,3.4vw,32px)">My Subjects</h1>
		<button class="btn btn-primary btn-sm" type="button" data-action="add">${icon('add')}Add Subject</button>
	</div>
	<p class="sub" style="margin-top:6px">${subjects.length} subject${subjects.length === 1 ? '' : 's'} tracked — tap a class after it happens.</p>
</section>

<section class="app-view">
	<div class="toolbar">
		<div class="search-box">
			${icon('search')}
			<input id="subject-search" type="search" placeholder="Search subjects, codes, teachers…" value="${esc(view.query)}" aria-label="Search subjects" data-bind="query"/>
		</div>
		<div class="chip-row">${chips}</div>
		<div class="select-wrap">
			<select id="subject-sort" aria-label="Sort subjects" data-bind="sort">
				<option value="recent" ${view.sort === 'recent' ? 'selected' : ''}>Recently added</option>
				<option value="name" ${view.sort === 'name' ? 'selected' : ''}>Name A → Z</option>
				<option value="name-desc" ${view.sort === 'name-desc' ? 'selected' : ''}>Name Z → A</option>
				<option value="pct-desc" ${view.sort === 'pct-desc' ? 'selected' : ''}>Attendance: high → low</option>
				<option value="pct-asc" ${view.sort === 'pct-asc' ? 'selected' : ''}>Attendance: low → high</option>
				<option value="missed-desc" ${view.sort === 'missed-desc' ? 'selected' : ''}>Most missed first</option>
			</select>
		</div>
	</div>
	<div class="results-region">${body}</div>
</section>`;
}

function pad(n) {
	return String(n).padStart(2, '0');
}

function dateKeyOf(d) {
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function fmtDateLong(key) {
	const [y, m, d] = key.split('-').map(Number);
	return new Date(y, m - 1, d).toLocaleDateString(undefined, {
		weekday: 'short',
		day: 'numeric',
		month: 'short',
		year: 'numeric',
	});
}

function fmtDateShort(key) {
	const [y, m, d] = key.split('-').map(Number);
	return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

function renderCalendar() {
	const { year, month, selected } = calView;
	const monthKey = `${year}-${pad(month + 1)}`;
	const summary = monthSummaryOf(records, monthKey);
	const todayKey = dateKeyOf(new Date());
	const firstWeekday = new Date(year, month, 1).getDay();
	const daysInMonth = new Date(year, month + 1, 0).getDate();
	const monthLabel = new Date(year, month, 1).toLocaleDateString(undefined, {
		month: 'long',
		year: 'numeric',
	});
	const barColor =
		summary.pct === null
			? 'var(--accent)'
			: summary.pct >= settings.defaultRequired
				? 'var(--success)'
				: 'var(--critical)';

	let cells = '';
	for (let i = 0; i < firstWeekday; i++) cells += '<div class="cal-cell cal-cell-empty"></div>';
	for (let d = 1; d <= daysInMonth; d++) {
		const key = `${monthKey}-${pad(d)}`;
		const counts = Object.values(records[key] || {}).reduce(
			(acc, entry) => {
				const c = dayCounts(entry);
				acc.present += c.present;
				acc.absent += c.absent;
				return acc;
			},
			{ present: 0, absent: 0 },
		);
		const cls = [
			'cal-cell',
			key === todayKey ? 'is-today' : '',
			key === selected ? 'is-selected' : '',
			key > todayKey ? 'is-future' : '',
		]
			.filter(Boolean)
			.join(' ');
		cells += `
<button class="${cls}" type="button" data-action="cal-select" data-date="${key}" aria-label="${fmtDateLong(key)}">
	<span class="cal-num">${d}</span>
	${counts.present > 0 || counts.absent > 0 ? `<span class="cal-counts">${counts.present > 0 ? '<i class="cal-dot p"></i>' : ''}${counts.absent > 0 ? '<i class="cal-dot a"></i>' : ''}</span>` : ''}
</button>`;
	}

	return `
<section class="app-view hero">
	<span class="hero-eyebrow">${icon('calendar')}Attendance calendar</span>
	<h1 style="font-size:clamp(24px,3.4vw,32px)">Pick a day, mark your classes</h1>
	<p class="sub">Tap a date to log each subject as Present or Absent. Everything stays in sync with your attendance math.</p>
</section>

<section class="app-view cal-card">
	<div class="cal-head">
		<div class="cal-nav">
			<button class="icon-btn mini" type="button" data-action="cal-prev" aria-label="Previous month">${icon('chevL')}</button>
			<h2>${esc(monthLabel)}</h2>
			<button class="icon-btn mini" type="button" data-action="cal-next" aria-label="Next month">${icon('chevR')}</button>
		</div>
		<button class="btn btn-ghost btn-sm" type="button" data-action="cal-today">${icon('zap')}Today</button>
	</div>

	<div class="cal-summary">
		<div class="cal-stat"><b>${summary.total}</b><span>classes</span></div>
		<div class="cal-stat good"><b>${summary.present}</b><span>attended</span></div>
		<div class="cal-stat bad"><b>${summary.absent}</b><span>missed</span></div>
		<div class="cal-stat"><b>${fmtPct(summary.pct)}</b><span>month</span></div>
	</div>
	<div class="cal-bar" title="Monthly attendance ${fmtPct(summary.pct)}">
		<div class="cal-bar-fill" data-width="${summary.pct === null ? 0 : Math.max(0, Math.min(100, summary.pct))}%" style="background:${barColor}"></div>
	</div>

	<div class="cal-week">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((w) => `<span>${w}</span>`).join('')}</div>
	<div class="cal-grid">${cells}</div>

	<div class="cal-legend">
		<span><i class="cal-dot p"></i>Attended</span>
		<span><i class="cal-dot a"></i>Missed</span>
		<span>${subjects.length} subject${subjects.length === 1 ? '' : 's'} tracked</span>
	</div>
</section>

${selected ? renderDayEditor(selected) : ''}`;
}

function renderDayEditor(key) {
	if (subjects.length === 0) {
		return `<section class="app-view">${emptyState('No subjects yet!', 'Add your first subject, then come back to mark its classes.', true)}</section>`;
	}
	const day = records[key] || {};
	const hasEntries = Object.keys(day).length > 0;
	const rows = subjects
		.map((sub) => {
			const counts = dayCounts(day[sub.id]);
			const sel = calSel[sub.id] ?? null;
			const badge =
				counts.total > 0
					? `<span class="ds-badge">${counts.total} class${counts.total === 1 ? '' : 'es'} already logged for this day</span>`
					: '';
			return `
<div class="day-subject">
	<div class="ds-info">
		<b>${esc(sub.name)}</b>
		${badge}
	</div>
	<div class="ds-toggle" role="group" aria-label="Mark ${esc(sub.name)}">
		<button class="ds-btn ds-present ${sel === 'present' ? 'active' : ''}" type="button" data-action="day-mark" data-subject="${sub.id}" data-mark="present">${icon('calCheck')}Present</button>
		<button class="ds-btn ds-absent ${sel === 'absent' ? 'active' : ''}" type="button" data-action="day-mark" data-subject="${sub.id}" data-mark="absent">${icon('calMiss')}Absent</button>
		<button class="ds-btn ds-clear ${sel === 'clear' ? 'active' : ''}" type="button" data-action="day-mark" data-subject="${sub.id}" data-mark="clear">Clear</button>
	</div>
</div>`;
		})
		.join('');

	return `
<section class="app-view day-panel">
	<div class="day-panel-head">
		<div>
			<h3>${fmtDateLong(key)}</h3>
			<p>${hasEntries ? 'Edit the entries for this day and save.' : 'No classes logged yet — mark each subject and save.'}</p>
		</div>
		${hasEntries ? `<button class="btn btn-danger btn-sm" type="button" data-action="day-clear-all">${icon('trash')}Clear day</button>` : ''}
	</div>
	${hasEntries ? '<div class="day-note">Tip: marking a subject replaces its already-logged entries for this day.</div>' : ''}
	${rows}
	<div class="day-panel-foot">
		<button class="btn btn-ghost" type="button" data-action="cal-deselect">Cancel</button>
		<button class="btn btn-primary" type="button" data-action="day-save">${icon('check')}Save day</button>
	</div>
</section>`;
}

function selectDay(key) {
	calView.selected = key;
	calSel = {};
	const day = records[key] || {};
	for (const sub of subjects) {
		const counts = dayCounts(day[sub.id]);
		if (counts.present === 1 && counts.absent === 0) calSel[sub.id] = 'present';
		else if (counts.present === 0 && counts.absent === 1) calSel[sub.id] = 'absent';
	}
	render();
}

function saveDay() {
	const key = calView.selected;
	if (!key) return;
	const oldDay = records[key] || {};
	const newDay = {};
	let touched = 0;
	for (const sub of subjects) {
		const sel = calSel[sub.id];
		if (sel === undefined) {
			if (oldDay[sub.id]) newDay[sub.id] = oldDay[sub.id];
			continue;
		}
		const oldCounts = dayCounts(oldDay[sub.id]);
		const newCounts =
			sel === 'present'
				? { present: 1, absent: 0 }
				: sel === 'absent'
					? { present: 0, absent: 1 }
					: { present: 0, absent: 0 };
		const dTotal = newCounts.present + newCounts.absent - oldCounts.total;
		const dAttended = newCounts.present - oldCounts.present;
		if (dTotal !== 0 || dAttended !== 0) {
			sub.total = Math.max(0, sub.total + dTotal);
			sub.attended = Math.max(0, sub.attended + dAttended);
			touched += 1;
		}
		if (sel !== 'clear') newDay[sub.id] = newCounts;
	}
	if (Object.keys(newDay).length > 0) records[key] = newDay;
	else delete records[key];
	persistSubjects();
	store.saveRecords(records);
	calView.selected = null;
	calSel = {};
	render();
	toast(
		touched > 0
			? `Saved ${fmtDateShort(key)} — ${touched} subject${touched === 1 ? '' : 's'} updated`
			: `No changes for ${fmtDateShort(key)}`,
	);
}

function clearDay() {
	const key = calView.selected;
	const oldDay = records[key];
	if (!oldDay || Object.keys(oldDay).length === 0) return;
	openConfirm({
		title: 'Clear this day?',
		message: `All attendance entries for ${fmtDateLong(key)} will be removed, and subject totals will be adjusted to match. This can't be undone.`,
		confirmLabel: 'Clear day',
		onConfirm: () => {
			for (const [id, entry] of Object.entries(oldDay)) {
				const sub = getSubject(id);
				if (!sub) continue;
				const c = dayCounts(entry);
				sub.total = Math.max(0, sub.total - c.total);
				sub.attended = Math.max(0, sub.attended - c.present);
			}
			delete records[key];
			persistSubjects();
			store.saveRecords(records);
			calView.selected = null;
			calSel = {};
			render();
			toast('Day cleared');
		},
	});
}

function historyDayCard(key) {
	const day = records[key] || {};
	const entries = Object.entries(day);
	const counts = entries.reduce(
		(acc, [, r]) => {
			const c = dayCounts(r);
			acc.present += c.present;
			acc.absent += c.absent;
			return acc;
		},
		{ present: 0, absent: 0 },
	);
	const total = counts.present + counts.absent;
	const chips = entries
		.map(([id, r]) => {
			const s = getSubject(id);
			const c = dayCounts(r);
			const cls = c.absent > 0 ? 'h-miss' : 'h-att';
			return `<span class="h-chip ${cls}">${c.present}/${c.absent} ${esc(s ? s.name : 'Deleted subject')}</span>`;
		})
		.join('');
	return `
<article class="history-day">
	<div class="h-day-head">
		<b>${fmtDateLong(key)}</b>
		<span class="h-day-counts">${counts.present}/${total} attended</span>
	</div>
	<div class="h-chips">${chips || '<span class="h-chip h-none">No entries</span>'}</div>
</article>`;
}

function renderHistory() {
	const isAll = histSubject === 'all';
	const sub = isAll ? null : getSubject(histSubject);
	const summary = recordsSummaryOf(records, sub ? sub.id : null);
	const dates = Object.keys(records)
		.filter((key) => !sub || records[key][sub.id])
		.sort()
		.reverse();

	const chips =
		`<button class="chip ${isAll ? 'active' : ''}" type="button" data-action="hist-filter" data-subject="all">All subjects<span class="n">${subjects.length}</span></button>` +
		subjects
			.map(
				(s) => `
<button class="chip ${histSubject === s.id ? 'active' : ''}" type="button" data-action="hist-filter" data-subject="${s.id}">${esc(s.name)}<span class="n">${recordsSummaryOf(records, s.id).total}</span></button>`,
			)
			.join('');

	let breakdown = '';
	if (isAll) {
		const rows = subjects
			.map((s) => {
				const st = recordsSummaryOf(records, s.id);
				if (st.total === 0) return '';
				return `
<div class="h-subject-row">
	<b>${esc(s.name)}</b>
	<span class="mini">
		<span>${st.total} class${st.total === 1 ? '' : 'es'}</span>
		<span class="h-good">${st.present} att</span>
		<span class="h-bad">${st.missed} miss</span>
		<span>${fmtPct(st.pct)}</span>
	</span>
</div>`;
			})
			.join('');
		if (rows) {
			breakdown = `
<section class="app-view">
	<div class="section-title" style="margin:26px 0 12px">
		<h2>By subject</h2>
		<span class="count-pill">from calendar records</span>
	</div>
	<div class="h-subject-grid">${rows}</div>
</section>`;
		}
	}

	let list;
	if (dates.length === 0) {
		list = isAll
			? `<section class="app-view">${emptyState('Nothing logged yet', 'Head to the Calendar, tap a date, and mark each subject Present or Absent.', true, 'Go to calendar', 'go-cal')}</section>`
			: `<section class="app-view">${emptyState('No history for this subject', `Nothing recorded on the calendar for ${sub ? sub.name : 'this subject'} yet.`, false)}</section>`;
	} else {
		list = `
<section class="app-view">
	<div class="section-title" style="margin:26px 0 12px">
		<h2>${isAll ? 'All days' : esc(sub ? sub.name : '')}</h2>
		<span class="count-pill">${dates.length} day${dates.length === 1 ? '' : 's'}</span>
	</div>
	<div class="history-list">${dates.map(historyDayCard).join('')}</div>
</section>`;
	}

	return `
<section class="app-view hero">
	<span class="hero-eyebrow">${icon('clock')}Attendance history</span>
	<h1 style="font-size:clamp(24px,3.4vw,32px)">Your log, day by day</h1>
	<p class="sub">${summary.total} classes across ${summary.days} day${summary.days === 1 ? '' : 's'}${isAll ? '' : ` — ${esc(sub ? sub.name : '')}`}. Recorded overall: ${fmtPct(summary.pct)}.</p>
</section>

<section class="app-view overview-grid">
	<div class="stat-card overall-card">
		<div class="stat-label">${icon('shield')}Recorded attendance</div>
		<div class="overall-wrap">${overviewRing(summary.total, summary.pct)}</div>
		<div class="stat-hint">${summary.present} of ${summary.total} classes attended</div>
	</div>
	<div class="stat-card">
		<div class="stat-label">${icon('calCheck')}Attended</div>
		<div class="stat-value">${summary.present}</div>
		<div class="stat-hint">classes attended</div>
	</div>
	<div class="stat-card">
		<div class="stat-label">${icon('calMiss')}Missed</div>
		<div class="stat-value">${summary.missed}</div>
		<div class="stat-hint">classes missed</div>
	</div>
	<div class="stat-card">
		<div class="stat-label">${icon('calendar')}Days logged</div>
		<div class="stat-value">${summary.days}</div>
		<div class="stat-hint">days with entries</div>
	</div>
</section>

<section class="app-view">
	<div class="toolbar"><div class="chip-row">${chips}</div></div>
</section>

${breakdown}
${list}`;
}

function renderSettings() {
	const dark = store.getTheme() === 'dark';
	return `
<section class="app-view hero">
	<span class="hero-eyebrow">${icon('gear')}Settings</span>
	<h1 style="font-size:clamp(24px,3.4vw,32px)">Make it yours</h1>
	<p class="sub">Defaults, appearance, and data. Everything here stays on this device.</p>
</section>

<section class="app-view settings-grid">
	<div class="setting-card">
		<h3>${icon('percent')}Default required attendance</h3>
		<p class="desc">New subjects will start with this required percentage. You can still change it per subject.</p>
		<div class="required-row">
			<input class="input" id="default-required" type="number" min="0" max="100" value="${settings.defaultRequired}" aria-label="Default required attendance percent"/>
			<button class="btn btn-primary" type="button" data-action="save-default">${icon('check')}Save</button>
		</div>
	</div>

	<div class="setting-card">
		<h3>${icon('moon')}Appearance</h3>
		<p class="desc">Dark mode is easier on the eyes during late-night study sessions.</p>
		<div class="setting-row">
			<div><b>Dark mode</b><small>Switch between light and dark themes</small></div>
			<label class="switch">
				<input type="checkbox" data-bind="theme" ${dark ? 'checked' : ''} aria-label="Toggle dark mode"/>
				<span class="track"></span>
			</label>
		</div>
	</div>

	<div class="setting-card">
		<h3>${icon('info')}About Attenprox</h3>
		<p class="desc">Everything you track is saved locally in your browser — nothing leaves your device. The app is structured so a cloud account and sync can be added later if we ever grow up.</p>
		<p class="desc" style="margin-top:4px">Calculations: attendance = attended ÷ total × 100. Bunk budget and "classes needed" are computed exactly for every edge case.</p>
	</div>

	<div class="setting-card danger-card">
		<h3>${icon('alert')}Danger zone</h3>
		<p class="desc">These actions can't be undone.</p>
		<div class="setting-row">
			<div><b>Clear attendance data</b><small>Remove all subjects, keep settings</small></div>
			<button class="btn btn-danger btn-sm" type="button" data-action="clear-subjects">${icon('trash')}Clear</button>
		</div>
		<div class="setting-row">
			<div><b>Reset application</b><small>Remove all data and restore defaults</small></div>
			<button class="btn btn-danger btn-sm" type="button" data-action="reset-app">${icon('database')}Reset</button>
		</div>
	</div>
</section>`;
}

function toast(message, kind = 'ok') {
	const root = $('#toast-root');
	const el = document.createElement('div');
	el.className = `toast toast-${kind}`;
	el.innerHTML = `${kind === 'ok' ? icon('check') : icon('alert')}<span>${esc(message)}</span>`;
	root.appendChild(el);
	setTimeout(() => {
		el.classList.add('out');
		setTimeout(() => el.remove(), 260);
	}, 2600);
}

function openModal(markup, { small = false, onMount } = {}) {
	const overlay = document.createElement('div');
	overlay.className = 'modal-overlay';
	overlay.innerHTML = `<div class="modal ${small ? 'modal-sm' : ''}" role="dialog" aria-modal="true">${markup}</div>`;
	document.body.appendChild(overlay);
	document.body.style.overflow = 'hidden';
	const modalEl = overlay.querySelector('.modal');
	overlay.addEventListener('click', (e) => {
		if (e.target === overlay && overlay.dataset.dismiss !== 'false') closeModal();
	});
	const prevFocus = document.activeElement;
	window.__attenproxFocused = prevFocus;
	requestAnimationFrame(() => {
		const first = modalEl.querySelector('input, button, select');
		if (first) first.focus();
	});
	if (onMount) onMount(modalEl);
	return overlay;
}

function closeModal() {
	const overlay = document.querySelector('.modal-overlay');
	if (!overlay) return;
	overlay.remove();
	document.body.style.overflow = '';
	const prev = window.__attenproxFocused;
	if (prev && typeof prev.focus === 'function') prev.focus();
}

document.addEventListener('keydown', (e) => {
	if (e.key === 'Escape' && document.querySelector('.modal-overlay')) closeModal();
});

function openConfirm({ title, message, confirmLabel = 'Delete', danger = true, onConfirm }) {
	const overlay = openModal(
		`
<div class="modal-head">
	<h2>${esc(title)}</h2>
</div>
<p style="color:var(--text-2);font-size:14.5px">${esc(message)}</p>
<div class="modal-foot">
	<button class="btn btn-ghost" type="button" data-action="confirm-no">Cancel</button>
	<button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" type="button" data-action="confirm-yes">${esc(confirmLabel)}</button>
</div>`,
		{ small: true },
	);
	overlay.dataset.dismiss = 'false';
	overlay.querySelector('[data-action="confirm-no"]').addEventListener('click', closeModal);
	overlay.querySelector('[data-action="confirm-yes"]').addEventListener('click', () => {
		closeModal();
		onConfirm();
	});
	return overlay;
}

function getSubject(id) {
	return subjects.find((s) => s.id === id);
}

function openSubjectForm(existing = null) {
	const isEdit = Boolean(existing);
	const data = existing || {
		name: '',
		code: '',
		teacher: '',
		required: settings.defaultRequired,
		total: 0,
		attended: 0,
	};

	const overlay = openModal(
		`
<div class="modal-head">
	<h2>${isEdit ? `Edit ${esc(data.name)}` : 'Add a new subject'}</h2>
	<p>${isEdit ? 'Update the details below.' : 'Fill in what you know — name is all that\'s required.'}</p>
</div>
<form id="subject-form" novalidate>
	<div class="form-grid">
		<div class="field full">
			<label for="f-name">Subject name <span class="req">*</span></label>
			<input class="input" id="f-name" name="name" type="text" maxlength="80" placeholder="e.g. Data Structures" value="${esc(data.name)}" required/>
			<span class="field-error" data-error="name"></span>
		</div>
		<div class="field">
			<label for="f-code">Subject code</label>
			<input class="input" id="f-code" name="code" type="text" maxlength="20" placeholder="e.g. CS301" value="${esc(data.code)}"/>
		</div>
		<div class="field">
			<label for="f-teacher">Teacher name</label>
			<input class="input" id="f-teacher" name="teacher" type="text" maxlength="60" placeholder="e.g. Prof. Sharma" value="${esc(data.teacher)}"/>
		</div>
		<div class="field">
			<label for="f-required">Required attendance %</label>
			<input class="input" id="f-required" name="required" type="number" min="0" max="100" value="${data.required}" required/>
			<span class="field-error" data-error="required"></span>
		</div>
		<div class="field">
			<label for="f-total">Total classes</label>
			<input class="input" id="f-total" name="total" type="number" min="0" value="${data.total}" required/>
			<span class="field-error" data-error="total"></span>
		</div>
		<div class="field">
			<label for="f-attended">Classes attended</label>
			<input class="input" id="f-attended" name="attended" type="number" min="0" value="${data.attended}" required/>
			<span class="field-error" data-error="attended"></span>
		</div>
	</div>
	<div class="form-preview" id="form-preview"></div>
	<div class="modal-foot">
		<button class="btn btn-ghost" type="button" data-action="form-cancel">Cancel</button>
		<button class="btn btn-primary" type="submit">${icon('check')}${isEdit ? 'Save changes' : 'Add subject'}</button>
	</div>
</form>`,
		{
			onMount(modalEl) {
				const form = modalEl.querySelector('#subject-form');
				const preview = modalEl.querySelector('#form-preview');
				const totalIn = modalEl.querySelector('#f-total');
				const attendedIn = modalEl.querySelector('#f-attended');

				const updatePreview = () => {
					const total = Number(totalIn.value);
					const attended = Number(attendedIn.value);
					const required = Number(modalEl.querySelector('#f-required').value);
					attendedIn.max = Math.max(0, total);
					if (total > 0 && Number.isFinite(total) && Number.isFinite(attended)) {
						const pct = (attended / total) * 100;
						const diff = Math.round(pct - required);
						preview.innerHTML =
							`Attendance will be <b>${Math.round(pct)}%</b> ` +
							(diff > 0
								? `— ${diff} points above your ${required}% target`
								: diff < 0
									? `— ${-diff} points below your ${required}% target`
									: `— exactly your ${required}% target`);
						preview.hidden = false;
					} else {
						preview.hidden = true;
					}
				};
				totalIn.addEventListener('input', updatePreview);
				attendedIn.addEventListener('input', updatePreview);
				modalEl.querySelector('#f-required').addEventListener('input', updatePreview);
				updatePreview();

				modalEl.querySelector('[data-action="form-cancel"]').addEventListener('click', closeModal);

				form.addEventListener('submit', (e) => {
					e.preventDefault();
					const payload = {
						name: modalEl.querySelector('#f-name').value.trim(),
						code: modalEl.querySelector('#f-code').value.trim(),
						teacher: modalEl.querySelector('#f-teacher').value.trim(),
						required:
							modalEl.querySelector('#f-required').value === ''
								? settings.defaultRequired
								: Number(modalEl.querySelector('#f-required').value),
						total: Number(totalIn.value),
						attended: Number(attendedIn.value),
					};
					const error = validSubject(payload);
					modalEl.querySelectorAll('[data-error]').forEach((el) => {
						el.classList.remove('show');
					});
					modalEl.querySelectorAll('.input[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
					if (error) {
						const fieldMap = { 'name': 'name' };
						if (error.includes('Required')) fieldMap.name = 'required';
						if (error.includes('Total')) fieldMap.name = 'total';
						if (error.includes('Attended')) fieldMap.name = 'attended';
						const field = fieldMap.name;
						modalEl.querySelector(`[data-error="${field}"]`).textContent = error;
						modalEl.querySelector(`[data-error="${field}"]`).classList.add('show');
						modalEl.querySelector(`#f-${field}`).setAttribute('aria-invalid', 'true');
						modalEl.querySelector(`#f-${field}`).focus();
						return;
					}
					if (isEdit) {
						Object.assign(existing, payload);
						toast('Subject updated');
					} else {
						subjects.push({
							id: newId(),
							createdAt: Date.now(),
							...payload,
						});
						toast(`${payload.name} added — nice start!`);
					}
					persistSubjects();
					closeModal();
					render();
				});
			},
		},
	);
}

function newId() {
	if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
	return `s-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function onAction(e) {
	const btn = e.target.closest('[data-action]');
	if (!btn) return;
	const action = btn.dataset.action;

	if (action === 'add') {
		openSubjectForm();
		return;
	}
	if (action === 'toggle-theme') {
		toggleTheme();
		return;
	}
	if (action === 'filter') {
		view.filter = btn.dataset.filter;
		render();
		return;
	}
	if (action === 'save-default') {
		const value = Number($('#default-required').value);
		if (!Number.isInteger(value) || value < 0 || value > 100) {
			toast('Required attendance must be 0–100', 'err');
			return;
		}
		settings.defaultRequired = value;
		store.saveSettings(settings);
		toast('Default required attendance saved');
		return;
	}
	if (action === 'clear-subjects') {
		openConfirm({
			title: 'Clear all subjects?',
			message: 'Are you sure you want to delete every subject and its attendance data? Your settings will be kept. This can\'t be undone.',
			confirmLabel: 'Clear everything',
			onConfirm: () => {
				subjects = [];
				records = {};
				store.clearSubjects();
				render();
				toast('All attendance data cleared');
			},
		});
		return;
	}
	if (action === 'reset-app') {
		openConfirm({
			title: 'Reset the app?',
			message: 'This removes every subject and restores the default settings. Everything you typed will be gone. Are you sure?',
			confirmLabel: 'Reset everything',
			onConfirm: () => {
				subjects = [];
				records = {};
				settings = { ...DEFAULT_SETTINGS };
				store.resetAll();
				view = { ...view, query: '', filter: 'all', sort: 'recent' };
				histSubject = 'all';
				updateThemeButton();
				document.dispatchEvent(new CustomEvent('attenprox:theme-change'));
				toast('Attenprox reset to factory state');
			},
		});
		return;
	}
	if (action === 'inc-attended' || action === 'inc-missed') {
		const sub = getSubject(btn.dataset.id);
		if (!sub) return;
		const present = action === 'inc-attended';
		sub.total += 1;
		if (present) sub.attended += 1;
		const key = dateKeyOf(new Date());
		const day = records[key] || (records[key] = {});
		const entry = day[sub.id] || (day[sub.id] = { present: 0, absent: 0 });
		if (present) entry.present += 1;
		else entry.absent += 1;
		persistSubjects();
		store.saveRecords(records);
		render();
		return;
	}
	if (action === 'cal-prev') {
		calView.month -= 1;
		if (calView.month < 0) {
			calView.month = 11;
			calView.year -= 1;
		}
		calView.selected = null;
		calSel = {};
		render();
		return;
	}
	if (action === 'cal-next') {
		calView.month += 1;
		if (calView.month > 11) {
			calView.month = 0;
			calView.year += 1;
		}
		calView.selected = null;
		calSel = {};
		render();
		return;
	}
	if (action === 'cal-today') {
		const now = new Date();
		calView.year = now.getFullYear();
		calView.month = now.getMonth();
		selectDay(dateKeyOf(now));
		return;
	}
	if (action === 'cal-select') {
		selectDay(btn.dataset.date);
		return;
	}
	if (action === 'cal-deselect') {
		calView.selected = null;
		calSel = {};
		render();
		return;
	}
	if (action === 'day-mark') {
		const subId = btn.dataset.subject;
		const mark = btn.dataset.mark;
		calSel[subId] = calSel[subId] === mark ? 'clear' : mark;
		render();
		return;
	}
	if (action === 'day-save') {
		saveDay();
		return;
	}
	if (action === 'day-clear-all') {
		clearDay();
		return;
	}
	if (action === 'hist-filter') {
		histSubject = btn.dataset.subject;
		render();
		return;
	}
	if (action === 'go-cal') {
		location.hash = '#/calendar';
		return;
	}
	if (action === 'edit') {
		const sub = getSubject(btn.dataset.id);
		if (sub) openSubjectForm(sub);
		return;
	}
	if (action === 'del') {
		const sub = getSubject(btn.dataset.id);
		if (!sub) return;
		openConfirm({
			title: `Delete ${sub.name}?`,
			message: 'Are you sure you want to delete this subject? All of its attendance history goes with it. This can\'t be undone.',
			confirmLabel: 'Delete subject',
			onConfirm: () => {
				subjects = subjects.filter((s) => s.id !== sub.id);
				for (const key of Object.keys(records)) {
					if (records[key][sub.id]) {
						delete records[key][sub.id];
						if (Object.keys(records[key]).length === 0) delete records[key];
					}
				}
				store.saveRecords(records);
				persistSubjects();
				render();
				toast(`${sub.name} deleted`);
			},
		});
	}
}

function patchResults() {
	const region = $('#main .results-region');
	if (!region) return;
	const list = filteredSubjects();
	if (subjects.length === 0) {
		region.innerHTML = emptyState('No subjects yet!', 'Add your first subject and start tracking your attendance.', true);
	} else if (list.length === 0) {
		region.innerHTML = emptyState('No subjects match', 'Try a different search or filter.', false);
	} else {
		region.innerHTML = `<div class="subjects-grid">${list.map((s) => subjectCard(s)).join('')}</div>`;
	}
	afterRender();
}

function onBind(e) {
	const el = e.target.closest('[data-bind]');
	if (!el) return;
	const bind = el.dataset.bind;
	if (bind === 'query') {
		view.query = el.value;
		patchResults();
	}
	if (bind === 'sort') {
		view.sort = el.value;
		patchResults();
	}
	if (bind === 'theme' && e.type === 'change') {
		toggleTheme();
	}
}

window.addEventListener('hashchange', () => {
	document.querySelector('.modal-overlay')?.remove();
	document.body.style.overflow = '';
	render();
});

document.addEventListener('click', (e) => {
	if (e.target.closest('[data-action]')) onAction(e);
});

document.addEventListener('input', onBind);
document.addEventListener('change', onBind);

document.addEventListener('attenprox:theme-change', render);

export function init() {
	subjects = store.getSubjects();
	records = store.getRecords();
	settings = store.getSettings();
	updateThemeButton();
	render();
}