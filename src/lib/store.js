const KEYS = {
	subjects: 'attenprox:subjects',
	records: 'attenprox:records',
	settings: 'attenprox:settings',
	theme: 'attenprox:theme',
};

export const DEFAULT_SETTINGS = { defaultRequired: 75 };

function read(key, fallback) {
	try {
		const raw = localStorage.getItem(key);
		return raw === null ? fallback : JSON.parse(raw);
	} catch (err) {
		return fallback;
	}
}

function write(key, value) {
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch (err) {}
}

export const store = {
	getSubjects() {
		const list = read(KEYS.subjects, []);
		return Array.isArray(list) ? list : [];
	},
	saveSubjects(subjects) {
		write(KEYS.subjects, subjects);
	},
	getRecords() {
		const data = read(KEYS.records, {});
		return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
	},
	saveRecords(records) {
		write(KEYS.records, records);
	},
	getSettings() {
		return { ...DEFAULT_SETTINGS, ...read(KEYS.settings, {}) };
	},
	saveSettings(settings) {
		write(KEYS.settings, settings);
	},
	getTheme() {
		try {
			return localStorage.getItem(KEYS.theme) === 'dark' ? 'dark' : 'light';
		} catch (err) {
			return 'light';
		}
	},
	setTheme(theme) {
		try {
			localStorage.setItem(KEYS.theme, theme);
		} catch (err) {}
		document.documentElement.setAttribute('data-theme', theme);
	},
	clearSubjects() {
		write(KEYS.subjects, []);
		write(KEYS.records, {});
	},
	resetAll() {
		this.clearSubjects();
		write(KEYS.settings, DEFAULT_SETTINGS);
		document.documentElement.setAttribute('data-theme', 'light');
		try {
			localStorage.setItem(KEYS.theme, 'light');
		} catch (err) {}
	},
};