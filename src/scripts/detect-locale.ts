/**
 * Opens the site in the language of the visitor, or in the one they picked in the navbar.
 *
 * Runs inline in the <head>, before the page is shown: docusaurus.config.ts turns the function
 * into a string, so it cannot use anything from outside its body.
 */
export function detectLocale(locales: string[], defaultLocale: string) {
	const { origin, pathname, search, hash } = window.location;

	try {
		const rememberChoice = (event: Event) => {
			const link = (event.target as Element).closest<HTMLElement>('a[lang]');

			if (link) {
				localStorage.setItem('locale', link.lang);
			}
		};

		document.addEventListener('click', rememberChoice);
		// Middle click and “Open in new tab”
		document.addEventListener('auxclick', rememberChoice);

		// The redirect below makes the site its own referrer, which hides from analytics where
		// the visitor came from.
		const referrer = sessionStorage.getItem('referrer');

		if (referrer !== null) {
			sessionStorage.removeItem('referrer');
			Object.defineProperty(document, 'referrer', { value: referrer });
		}

		if (
			// The link already asks for a language
			locales.includes(pathname.split('/')[1]) ||
			// The visitor moves around the site
			document.referrer.startsWith(origin + '/') ||
			/bot|crawl|spider/i.test(navigator.userAgent)
		) {
			return;
		}

		const chosen = localStorage.getItem('locale');
		const language = (tag: string) => tag.toLowerCase().split('-')[0];
		const locale = (chosen ? [chosen] : navigator.languages)
			.map(tag => locales.find(it => language(it) === language(tag)))
			.find(Boolean);

		if (locale && locale !== defaultLocale) {
			sessionStorage.setItem('referrer', document.referrer);
			window.location.replace('/' + locale + pathname + search + hash);
		}
	} catch {
		// The browser blocks the storage, so a choice of language could not be remembered
	}
}
