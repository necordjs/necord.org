import { translate } from '@docusaurus/Translate';
import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';
import { listStorageKeys } from '@docusaurus/theme-common';
import * as CookieConsent from 'vanilla-cookieconsent';
import 'vanilla-cookieconsent/dist/cookieconsent.css';

declare global {
	interface Window {
		gtag?: (...args: unknown[]) => void;
	}
}

// Cookies and localStorage keys of Google Analytics and Yandex Metrica
const ANALYTICS_KEYS = /^_(ga|gid|gat|gcl|ym)/;

const link = (href: string, text: string) =>
	`<a class="cc__link" href="${href}" target="_blank" rel="noopener noreferrer">${text}</a>`;

if (ExecutionEnvironment.canUseDOM) {
	// The library keeps Tab inside the banner, although the page behind it stays usable.
	document.addEventListener(
		'keydown',
		event => {
			if (event.key === 'Tab' && (event.target as Element).closest('#cc-main .cm')) {
				event.stopPropagation();
			}
		},
		true
	);

	const locale = document.documentElement.lang;

	const acceptAllBtn = translate({
		id: 'cookieConsent.accept',
		message: 'Accept',
		description: 'The button that accepts all cookies'
	});
	const acceptNecessaryBtn = translate({
		id: 'cookieConsent.reject',
		message: 'Reject',
		description: 'The button that rejects all optional cookies'
	});

	CookieConsent.run({
		// Docusaurus resets the class list of <html>, which hides the banner. With a custom root
		// the library also sets its state classes there.
		root: 'body',
		// The site is served from both necord.org and www.necord.org, which must share one choice
		cookie: { domain: window.location.hostname.replace(/^www\./, '') },
		categories: {
			necessary: { enabled: true, readOnly: true },
			// Unlocks the Google Tag Manager script from `headTags` in docusaurus.config.ts
			analytics: {
				autoClear: {
					cookies: [{ name: ANALYTICS_KEYS }],
					// Google Tag Manager cannot be unloaded from a running page
					reloadPage: true
				}
			}
		},
		onChange: () => {
			if (!CookieConsent.acceptedCategory('analytics')) {
				// Keeps Google Analytics from writing its cookies again before the page reloads
				window.gtag?.('consent', 'update', { analytics_storage: 'denied' });
			}
		},
		guiOptions: {
			consentModal: { layout: 'box inline', position: 'bottom right' }
		},
		language: {
			default: locale,
			translations: {
				[locale]: {
					consentModal: {
						title: translate({
							id: 'cookieConsent.banner.title',
							message: 'Can we use analytics cookies?',
							description: 'The title of the cookie banner'
						}),
						description: translate({
							id: 'cookieConsent.banner.description',
							message:
								'They show us which pages of the docs people read, so we know what to improve. Google Analytics and Yandex Metrica stay off until you accept, and you can change your choice at any time in the footer.',
							description: 'The text of the cookie banner'
						}),
						acceptAllBtn,
						acceptNecessaryBtn,
						showPreferencesBtn: translate({
							id: 'cookieConsent.banner.settings',
							message: 'Settings',
							description:
								'The button in the cookie banner that opens the cookie settings'
						})
					},
					preferencesModal: {
						title: translate({
							id: 'cookieConsent.settings.title',
							message: 'Cookie settings',
							description: 'The title of the cookie settings and the footer button'
						}),
						acceptAllBtn,
						acceptNecessaryBtn,
						savePreferencesBtn: translate({
							id: 'cookieConsent.settings.save',
							message: 'Save',
							description: 'The button that saves the cookie settings'
						}),
						closeIconLabel: translate({
							id: 'cookieConsent.settings.close',
							message: 'Close',
							description:
								'The ARIA label of the button that closes the cookie settings'
						}),
						sections: [
							{
								title: translate({
									id: 'cookieConsent.necessary.title',
									message: 'Necessary',
									description: 'The title of the necessary cookies category'
								}),
								description: translate({
									id: 'cookieConsent.necessary.description',
									message:
										'Remembers the choice you make here, your language and site theme, the announcements you closed and your recent searches.',
									description: 'The description of the necessary cookies category'
								}),
								linkedCategory: 'necessary'
							},
							{
								title: translate({
									id: 'cookieConsent.analytics.title',
									message: 'Analytics',
									description: 'The title of the analytics cookies category'
								}),
								description: translate(
									{
										id: 'cookieConsent.analytics.description',
										message:
											'Google Analytics and Yandex Metrica count visits and show us which pages are read. Yandex Metrica can also record scrolling, clicks and mouse movements on the page. They use the _ga, _ga_* and _ym_* cookies, which last up to 2 years. {link} · {yandexLink}',
										description:
											'The description of the analytics cookies category. {link} is cookieConsent.analytics.link, {yandexLink} is cookieConsent.analytics.yandexLink'
									},
									{
										link: link(
											'https://policies.google.com/technologies/partner-sites',
											translate({
												id: 'cookieConsent.analytics.link',
												message: 'How Google uses this data',
												description:
													'The link to the Google page about data usage in the analytics category'
											})
										),
										yandexLink: link(
											'https://yandex.com/legal/confidential/',
											translate({
												id: 'cookieConsent.analytics.yandexLink',
												message: 'How Yandex uses this data',
												description:
													'The link to the Yandex page about data usage in the analytics category'
											})
										)
									}
								),
								linkedCategory: 'analytics'
							}
						]
					}
				}
			}
		}
	}).then(() => {
		if (!CookieConsent.acceptedCategory('analytics')) {
			// Left over from an expired choice, or from the time before the banner
			CookieConsent.eraseCookies(ANALYTICS_KEYS);
			listStorageKeys()
				.filter(key => ANALYTICS_KEYS.test(key))
				.forEach(key => localStorage.removeItem(key));
		}

		// The library reads the stored choice only on load, so a page left open in another tab or
		// restored with the Back button may still follow an older one.
		const reloadIfChoiceChanged = () => {
			const isStored = !!CookieConsent.getCookie('categories')?.includes('analytics');

			if (isStored !== CookieConsent.acceptedCategory('analytics')) {
				window.location.reload();
			}
		};

		document.addEventListener('visibilitychange', () => {
			if (document.visibilityState === 'visible') {
				reloadIfChoiceChanged();
			}
		});
		window.addEventListener('pageshow', event => {
			if (event.persisted) {
				reloadIfChoiceChanged();
			}
		});
	});
}
