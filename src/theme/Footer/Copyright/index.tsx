import Translate from '@docusaurus/Translate';
import Copyright from '@theme-original/Footer/Copyright';
import type { Props } from '@theme/Footer/Copyright';
import React from 'react';
import { showPreferences } from 'vanilla-cookieconsent';

export default function FooterCopyright(props: Props) {
	return (
		<>
			<Copyright {...props} />
			<button
				type="button"
				aria-haspopup="dialog"
				className="clean-btn mt-2 text-sm hover:underline"
				onClick={showPreferences}
			>
				<Translate
					id="cookieConsent.settings.title"
					description="The title of the cookie settings and the footer button"
				>
					Cookie settings
				</Translate>
			</button>
		</>
	);
}
