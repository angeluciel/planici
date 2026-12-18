"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { PasswordStepSchema } from "@planici/schemas";
import { Eye, EyeClosed } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { PasswordCriteria } from "@/app/[lang]/(auth)/register/_components/password-criteria";
import { Button, buttonVariants } from "@/components/ui/actions/button";
import { Alert } from "@/components/ui/feedback/alert";
import { Input } from "@/components/ui/inputs/input";
import { resetPassword } from "@/lib/api/password-recovery";
import { useFieldError } from "@/lib/form";

type View = "form" | "success" | "expired" | "invalid";

// Stable, so React calls it once, when the heading appears.
const focusOnMount = (heading: HTMLHeadingElement | null) => heading?.focus();

/**
 * What replaces the form (SPEC-0012 §8). Its link is a plain one on purpose: the
 * next page must load in full, or it would keep this page's no-referrer policy
 * and Google's sign-in script might refuse it (P-5).
 */
function FinalState({
	title,
	description,
	href,
	action,
}: Readonly<{
	title: string;
	description: string;
	href: string;
	action: string;
}>) {
	const s = buttonVariants({ variant: "primary", size: "md" });

	return (
		<div className="flex flex-col w-full gap-8 items-center">
			<div className="flex flex-col items-center gap-2 text-center">
				<h1
					ref={focusOnMount}
					tabIndex={-1}
					className="font-heading-lg outline-none"
				>
					{title}
				</h1>
				<p className="font-body-md text-text-accent-gray">{description}</p>
			</div>
			<a href={href} className={s.root()}>
				<span className={s.label()}>{action}</span>
			</a>
		</div>
	);
}

/** "Nova senha" (SPEC-0012 §4.3, §8). */
export default function ResetPasswordForm({
	token,
}: Readonly<{ token: string | null }>) {
	const t = useTranslations("auth.reset-password");
	const toggle = useTranslations("auth.register.steps.second");
	const validation = useTranslations("validation");
	const fieldError = useFieldError();
	const locale = useLocale();

	const [view, setView] = useState<View>(token ? "form" : "invalid");
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [showPassword, setShowPassword] = useState(false);
	const [showConfirm, setShowConfirm] = useState(false);

	const { control, formState, register, handleSubmit } = useForm({
		resolver: zodResolver(PasswordStepSchema),
		defaultValues: { password: "", confirmPassword: "" },
		mode: "onBlur",
	});
	const password = useWatch({ control, name: "password" });
	const passwordError = formState.errors.password?.message;
	const confirmError = formState.errors.confirmPassword?.message;

	async function save(newPassword: string) {
		if (!token) return;
		setSaving(true);
		setError(null);

		const result = await resetPassword(token, newPassword);

		setSaving(false);
		if (result.ok) setView("success");
		else if (result.error === "token.expired") setView("expired");
		else if (result.error === "token.invalid") setView("invalid");
		else setError(result.error);
	}

	function errorMessage(key: string) {
		if (key === "code.rate-limited") return t("errors.rate-limited");
		if (key === "network.unavailable") return validation("network.unavailable");
		return validation("unexpected");
	}

	if (view === "success")
		return (
			<FinalState
				title={t("success.title")}
				description={t("success.description")}
				href={`/${locale}/login`}
				action={t("success.sign-in")}
			/>
		);

	if (view !== "form")
		return (
			<FinalState
				title={t(`${view}.title`)}
				description={validation(`token.${view}`)}
				href={`/${locale}/forgot-password`}
				action={t("request-new")}
			/>
		);

	return (
		<div className="flex flex-col w-full gap-8 items-center">
			<div className="flex flex-col items-center gap-2 text-center">
				<h1 className="font-heading-lg">{t("title")}</h1>
				<p className="font-body-md text-text-accent-gray">{t("description")}</p>
			</div>
			<form
				noValidate
				onSubmit={handleSubmit((values) => save(values.password))}
				className="flex flex-col w-full gap-4"
			>
				{error && <Alert tone="danger">{errorMessage(error)}</Alert>}
				<div className="flex flex-col w-full">
					<Input
						type={showPassword ? "text" : "password"}
						autoComplete="new-password"
						{...register("password")}
						label={t("password-label")}
						help={fieldError(passwordError) ?? ""}
						status={passwordError ? "error" : "default"}
						trailingIcon={showPassword ? EyeClosed : Eye}
						trailingIconLabel={toggle(
							showPassword ? "hide-password" : "show-password",
						)}
						onTrailingIconClick={() => setShowPassword((shown) => !shown)}
					/>
					<PasswordCriteria value={password} />
				</div>
				<Input
					type={showConfirm ? "text" : "password"}
					autoComplete="new-password"
					{...register("confirmPassword")}
					label={t("confirm-label")}
					help={fieldError(confirmError) ?? ""}
					status={confirmError ? "error" : "default"}
					trailingIcon={showConfirm ? EyeClosed : Eye}
					trailingIconLabel={toggle(
						showConfirm ? "hide-password" : "show-password",
					)}
					onTrailingIconClick={() => setShowConfirm((shown) => !shown)}
				/>
				<Button
					type="submit"
					variant="primary"
					disabled={saving}
					text={saving ? t("submitting") : t("submit")}
				/>
			</form>
		</div>
	);
}
