import { getMessages } from "@planici/i18n";
import { createTranslator } from "next-intl";
import { render, toPlainText } from "react-email";
import EmailChangedNoticeEmail, { type EmailChangedNoticeEmailProps } from "../emails/EmailChangedNoticeEmail.js";

export async function renderEmailChangedNotice(props: EmailChangedNoticeEmailProps) {
	const locale = props.locale ?? "en-US";
	const html = await render(<EmailChangedNoticeEmail {...props} />);
	const text = toPlainText(html);
	const t = createTranslator({
		locale,
		messages: getMessages(locale),
		namespace: "emails.email-changed-notice",
	});

	return {
		subject: t("subject"),
		html,
		text,
	};
}
