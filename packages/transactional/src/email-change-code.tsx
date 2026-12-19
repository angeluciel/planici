import { getMessages } from "@planici/i18n";
import { createTranslator } from "next-intl";
import { render, toPlainText } from "react-email";
import EmailChangeCodeEmail, { type EmailChangeCodeEmailProps } from "../emails/EmailChangeCodeEmail.js";

export async function renderEmailChangeCode(props: EmailChangeCodeEmailProps) {
	const locale = props.locale ?? "en-US";
	const html = await render(<EmailChangeCodeEmail {...props} />);
	const text = toPlainText(html);
	const t = createTranslator({
		locale,
		messages: getMessages(locale),
		namespace: "emails.email-change-code",
	});

	return {
		subject: t("subject"),
		html,
		text,
	};
}
