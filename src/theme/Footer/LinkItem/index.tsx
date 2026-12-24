import LinkItem from '@theme-original/Footer/LinkItem';
import type { Props } from '@theme/Footer/LinkItem';
import React from 'react';
import { showPreferences } from 'vanilla-cookieconsent';

export default function FooterLinkItem(props: Props) {
	if (props.item.href === '#cookie-settings') {
		return (
			<button
				type="button"
				aria-haspopup="dialog"
				className="clean-btn footer__link-item text-left"
				onClick={showPreferences}
			>
				{props.item.label}
			</button>
		);
	}

	return <LinkItem {...props} />;
}
