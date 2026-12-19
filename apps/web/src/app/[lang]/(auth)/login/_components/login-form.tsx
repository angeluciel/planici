"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { EmailLoginSchema, type Profile } from "@planici/schemas";
import { Eye, EyeClosed } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { type FieldPath, useForm } from "react-hook-form";
import type z from "zod";
import { Button } from "@/components/ui/actions/button";
import { Alert } from "@/components/ui/feedback/alert";
import { Checkbox } from "@/components/ui/inputs/checkbox";
import { Input } from "@/components/ui/inputs/input";
import type { FieldStatus } from "@/components/ui/inputs/input-variants";
import { Link, useRouter } from "@/i18n/navigation";
import { isGoogleConfigured } from "@/lib/api/google";
import { login, signInWithGoogle } from "@/lib/api/login";
import { useFieldError } from "@/lib/form";
import { cn } from "@/lib/utils";
import { EMPTY_LOGIN_DATA } from "@/types/login";

const DEFAULT_REDIRECT = "/orgs";

type LoginFormValues = z.infer<typeof EmailLoginSchema>;

function safeRedirect(next: string | null): string {
	if (!next) return DEFAULT_REDIRECT;
	if (!next.startsWith("/") || next.startsWith("//")) return DEFAULT_REDIRECT;
	return next;
}

export default function LoginForm() {
	const [showPassword, setShowPassword] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [submitError, setSubmitError] = useState<string | null>(null);

	const t = useTranslations();
	const fieldError = useFieldError();

	const router = useRouter();
	const searchParams = useSearchParams();

	const { getFieldState, formState, register, handleSubmit, getValues } =
		useForm({
			resolver: zodResolver(EmailLoginSchema),
			defaultValues: EMPTY_LOGIN_DATA,
			mode: "onBlur",
		});
	const { errors } = formState;

	const statusOf = (name: FieldPath<LoginFormValues>): FieldStatus => {
		const { error, isDirty, invalid } = getFieldState(name, formState);
		if (error) return "error";
		if (isDirty && !invalid) return "success";
		return "default";
	};

	// SPEC-0011 R20: the app opens in the account's preferred language
	function onAuthenticated(profile: Profile | null) {
		const next = safeRedirect(searchParams.get("next"));
		const language = profile?.preferences.language;
		if (language) router.push(next, { locale: language });
		else router.push(next);
	}

	async function submit(values: LoginFormValues) {
		setIsSubmitting(true);
		setSubmitError(null);

		try {
			const result = await login({ ...values });

			if (!result.ok) {
				setSubmitError(result.error);
				return;
			}

			onAuthenticated(result.profile);
		} catch {
			setSubmitError("unexpected");
		} finally {
			setIsSubmitting(false);
		}
	}

	async function onGoogleSignIn() {
		setIsSubmitting(true);
		setSubmitError(null);

		try {
			const result = await signInWithGoogle(getValues("rememberMe"));

			if (!result.ok) {
				setSubmitError(result.error);
				return;
			}

			onAuthenticated(result.profile);
		} catch {
			setSubmitError("unexpected");
		} finally {
			setIsSubmitting(false);
		}
	}

	return (
		<form
			onSubmit={handleSubmit(submit)}
			className="flex flex-col gap-2 w-full"
		>
			{submitError && <Alert tone="danger">{fieldError(submitError)}</Alert>}
			<button
				type="button"
				onClick={() => void onGoogleSignIn()}
				disabled={!isGoogleConfigured || isSubmitting}
				title={
					isGoogleConfigured ? undefined : t("auth.login.google-unavailable")
				}
				className={cn(
					"w-full px-4 h-10 gap-2 border-2 border-border font-body-sm font-medium rounded-md",
					"disabled:cursor-not-allowed disabled:opacity-60",
				)}
			>
				{t("auth.login.google-btn")}
			</button>

			<div className="flex gap-2 items-center text-text-bold w-full">
				<div className="h-px w-full bg-background-accent-gray-subtle" />
				{t("auth.login.divider")}
				<div className="h-px w-full bg-background-accent-gray-subtle" />
			</div>

			<Input
				autoComplete="email"
				{...register("email")}
				label={t("common.inputs.email.label")}
				placeholder={t("common.inputs.email.placeholder")}
				help={fieldError(errors.email?.message) ?? ""}
				status={statusOf("email")}
			/>

			<div className="flex flex-col w-full">
				<Input
					autoComplete="current-password"
					{...register("password")}
					type={showPassword ? "text" : "password"}
					label={t("common.inputs.password.label")}
					placeholder={t("common.inputs.password.placeholder")}
					help={fieldError(errors.password?.message) ?? ""}
					status={statusOf("password")}
					trailingIcon={showPassword ? EyeClosed : Eye}
					trailingIconLabel={
						showPassword
							? t("auth.login.hide-password")
							: t("auth.login.show-password")
					}
					onTrailingIconClick={() => setShowPassword((visible) => !visible)}
				/>
				<Link
					className={cn("ml-auto relative -mt-2 link-colors font-body-sm")}
					href={"/forgot-password"}
				>
					{t("auth.login.forgot")}
				</Link>
			</div>
			<div className="flex flex-col gap-4">
				<Checkbox
					label={t("auth.login.checkbox")}
					{...register("rememberMe")}
				/>
				<div className="flex flex-col items-end">
					<Button
						disabled={isSubmitting}
						type="submit"
						variant="primary"
						text={t("auth.login.next-btn")}
					/>
					<span className="font-body-sm">
						{t("auth.login.redirect.text")}
						<Link className="link-colors" href={"register"}>
							{t("auth.login.redirect.link")}
						</Link>
					</span>
				</div>
			</div>
		</form>
	);
}
