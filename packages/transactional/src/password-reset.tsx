import { getMessages } from "@planici/i18n";
import { createTranslator } from "next-intl";
import { render, toPlainText } from "react-email";
import PasswordResetEmail, { type PasswordResetEmailProps } from "../emails/PasswordResetEmail.js";

export async function renderPasswordReset(props: PasswordResetEmailProps) {
	const html = await render(<PasswordResetEmail {...props} />);
	const text = toPlainText(html);
	const t = createTranslator({
		locale: props.locale,
		messages: getMessages(props.locale),
		namespace: "emails.password-reset",
	});

	return {
		subject: t("subject"),
		html,
		text,
	};
}
