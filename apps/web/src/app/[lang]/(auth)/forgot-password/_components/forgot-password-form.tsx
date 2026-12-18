"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ForgotPasswordSchema, type LocaleInput } from "@planici/schemas";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/actions/button";
import { Alert } from "@/components/ui/feedback/alert";
import { Input } from "@/components/ui/inputs/input";
import { useResendCooldown } from "@/hooks/use-resend-cooldown";
import { Link } from "@/i18n/navigation";
import { requestPasswordReset } from "@/lib/api/password-recovery";
import { useFieldError } from "@/lib/form";

const EmailFormSchema = ForgotPasswordSchema.pick({ email: true });

// Stable, so React calls it once, when the heading appears.
const focusOnMount = (heading: HTMLHeadingElement | null) => heading?.focus();

/**
 * "Esqueci minha senha" (SPEC-0012 §4.1, §8). The sent state never says whether
 * an account exists (R2).
 */
export default function ForgotPasswordForm() {
	const t = useTranslations("auth.forgot-password");
	const common = useTranslations("common.inputs.email");
	const validation = useTranslations("validation");
	const fieldError = useFieldError();
	const locale = useLocale() as LocaleInput;

	const [sentTo, setSentTo] = useState<string | null>(null);
	const [sending, setSending] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const { secondsLeft, isCoolingDown, start } = useResendCooldown();

	const { formState, register, handleSubmit, getValues } = useForm({
		resolver: zodResolver(EmailFormSchema),
		defaultValues: { email: "" },
		mode: "onBlur",
	});
	const emailError = formState.errors.email?.message;

	async function send(address: string) {
		setSending(true);
		setError(null);

		const result = await requestPasswordReset(address, locale);

		setSending(false);
		if (!result.ok) {
			setError(result.error);
			return;
		}
		// only a 202 starts the wait (§4.1 step 5)
		start();
		setSentTo(address);
	}

	function errorMessage(key: string) {
		if (key === "code.rate-limited") return t("errors.rate-limited");
		if (key === "network.unavailable") return validation("network.unavailable");
		return validation("unexpected");
	}

	const alert = error && <Alert tone="danger">{errorMessage(error)}</Alert>;
	const backToLogin = (
		<Link className="link-colors font-body-sm" href="/login">
			{t("back-to-login")}
		</Link>
	);

	if (sentTo !== null) {
		let resendLabel = t("sent.resend");
		if (sending) resendLabel = t("submitting");
		else if (isCoolingDown)
			resendLabel = t("sent.resend-wait", { seconds: secondsLeft });

		return (
			<div key="sent" className="flex flex-col w-full gap-8 items-center">
				<div className="flex flex-col items-center gap-2 text-center">
					<h1
						ref={focusOnMount}
						tabIndex={-1}
						className="font-heading-lg outline-none"
					>
						{t("sent.title")}
					</h1>
					<p className="font-body-md text-text-accent-gray wrap-anywhere">
						{t("sent.description", { email: sentTo })}
					</p>
				</div>
				{alert}
				<div className="flex flex-col w-full gap-4 items-center">
					<Button
						variant="secondary"
						text={resendLabel}
						disabled={sending || isCoolingDown}
						onPress={() => void send(sentTo)}
					/>
					{backToLogin}
				</div>
			</div>
		);
	}

	return (
		<div key="ready" className="flex flex-col w-full gap-8 items-center">
			<div className="flex flex-col items-center gap-2 text-center">
				<h1 className="font-heading-lg">{t("title")}</h1>
				<p className="font-body-md text-text-accent-gray">{t("description")}</p>
			</div>
			<form
				noValidate
				// the address as typed: the resolver's copy is lower-cased
				onSubmit={handleSubmit(() => send(getValues("email").trim()))}
				className="flex flex-col w-full gap-2"
			>
				{alert}
				<Input
					type="email"
					autoComplete="email"
					{...register("email")}
					label={common("label")}
					placeholder={common("placeholder")}
					help={fieldError(emailError) ?? ""}
					status={emailError ? "error" : "default"}
				/>
				<div className="flex flex-col gap-4 items-center">
					<Button
						type="submit"
						variant="primary"
						disabled={sending}
						text={sending ? t("submitting") : t("submit")}
					/>
					{backToLogin}
				</div>
			</form>
		</div>
	);
}
