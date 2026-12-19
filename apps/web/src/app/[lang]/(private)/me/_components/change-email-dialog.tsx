"use client";

import {
	ConfirmEmailChangeSchema,
	type Profile,
	RequestEmailChangeSchema,
} from "@planici/schemas";
import { CircleAlert, Eye, EyeClosed } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { type FormEvent, useEffect, useId, useState } from "react";
import { OtpInput } from "@/components/primitives/otp/input-otp";
import { Button } from "@/components/ui/actions/button";
import { SpinnerIcon } from "@/components/ui/feedback/spinner-icon";
import { useToast } from "@/components/ui/feedback/toast";
import { Input } from "@/components/ui/inputs/input";
import { usePathname, useRouter } from "@/i18n/navigation";
import { confirmEmailChange, requestEmailChange } from "@/lib/api/profile";
import { isSignedOut } from "@/lib/api/signed-out";
import { useRequiredProfile } from "@/lib/profile";
import { ProfileDialog } from "./profile-dialog";
import { useProfileMessage } from "./profile-messages";

// R8: how long before another code may be asked for an address; R11: how long a code lives
const RESEND_SECONDS = 60;
const CODE_MINUTES = 15;

type Step = "form" | "code";
type FormField = "email" | "currentPassword";
type FormErrors = Partial<Record<FormField, string>>;

const EMAIL_KEYS = new Set([
	"email.required",
	"email.invalid",
	"email.taken",
	"email.unchanged",
]);
const PASSWORD_KEYS = new Set([
	"currentPassword.required",
	"currentPassword.invalid",
	"account.no-password",
]);

const clock = (seconds: number) =>
	`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

// "Trocar e-mail" and "Confirme o novo e-mail" (SPEC-0011 §4.3). The parent mounts
// it with a new key per opening: the typed values live only until it closes.
export function ChangeEmailDialog({
	open,
	onClose,
	profile,
}: Readonly<{ open: boolean; onClose: () => void; profile: Profile }>) {
	const t = useTranslations("profile");
	const locale = useLocale();
	const message = useProfileMessage();
	const toast = useToast();
	const router = useRouter();
	const pathname = usePathname();
	const { setProfile } = useRequiredProfile();
	const formId = useId();

	const [step, setStep] = useState<Step>("form");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [showPassword, setShowPassword] = useState(false);
	const [errors, setErrors] = useState<FormErrors>({});
	const [lockedMinutes, setLockedMinutes] = useState<number | null>(null);
	const [sending, setSending] = useState(false);

	// the address the code went to, normalized as the system reads it
	const [sentTo, setSentTo] = useState("");
	const [sentAt, setSentAt] = useState(0);
	const [now, setNow] = useState(0);
	const [code, setCode] = useState("");
	const [codeError, setCodeError] = useState<string | null>(null);
	const [confirming, setConfirming] = useState(false);

	const busy = sending || confirming;
	const remaining =
		step === "code"
			? Math.max(0, Math.ceil((sentAt + RESEND_SECONDS * 1000 - now) / 1000))
			: 0;
	const waiting = remaining > 0;

	useEffect(() => {
		if (!waiting) return;
		const id = setInterval(() => setNow(Date.now()), 1000);
		return () => clearInterval(id);
	}, [waiting]);

	function leaveSignedOut() {
		router.replace({ pathname: "/login", query: { next: pathname } });
	}

	// asks for a code; true once it was sent
	async function requestCode(): Promise<boolean> {
		const parsed = RequestEmailChangeSchema.safeParse({
			email,
			currentPassword: password,
			locale,
		});
		if (!parsed.success) {
			const found: FormErrors = {};
			for (const issue of parsed.error.issues) {
				const field: FormField = issue.message.startsWith("currentPassword")
					? "currentPassword"
					: "email";
				if (!found[field]) found[field] = message(issue.message);
			}
			setErrors(found);
			return false;
		}

		setSending(true);
		const result = await requestEmailChange(parsed.data);
		setSending(false);

		if (result.ok) {
			setSentTo(parsed.data.email);
			setSentAt(Date.now());
			setNow(Date.now());
			return true;
		}
		if (isSignedOut(result.error)) leaveSignedOut();
		else if (result.error === "account.locked") {
			setLockedMinutes(result.retryAfterMinutes ?? 1);
		} else if (EMAIL_KEYS.has(result.error)) {
			setErrors({ email: message(result.error) });
		} else if (PASSWORD_KEYS.has(result.error)) {
			setErrors({ currentPassword: message(result.error) });
		} else toast.show(message(result.error), "danger");
		return false;
	}

	async function submitForm(event: FormEvent) {
		event.preventDefault();
		if (busy) return;
		setErrors({});
		setLockedMinutes(null);
		if (await requestCode()) {
			setCode("");
			setCodeError(null);
			setStep("code");
		}
	}

	async function resend() {
		if (busy || waiting) return;
		if (await requestCode()) {
			toast.show(t("email.resentToast", { email: sentTo }));
		}
	}

	async function submitCode(event: FormEvent) {
		event.preventDefault();
		if (busy) return;

		// nothing typed is "required"; the schema calls any wrong length "length"
		if (code === "") {
			setCodeError(message("code.required"));
			return;
		}
		const parsed = ConfirmEmailChangeSchema.safeParse({ email: sentTo, code });
		if (!parsed.success) {
			const issue = parsed.error.issues.find((i) => i.path[0] === "code");
			setCodeError(message(issue?.message ?? "code.invalid"));
			return;
		}

		setConfirming(true);
		const result = await confirmEmailChange(parsed.data);
		setConfirming(false);

		if (result.ok) {
			setProfile(result.profile);
			toast.show(t("email.changedToast"));
			onClose();
			return;
		}
		if (isSignedOut(result.error)) leaveSignedOut();
		else if (result.error === "code.invalid" && result.remainingAttempts) {
			setCodeError(
				t("validation.codeWrong", { count: result.remainingAttempts }),
			);
		} else if (
			[
				"code.invalid",
				"code.expired",
				"code.attempts",
				"code.required",
				"code.length",
			].includes(result.error)
		) {
			setCodeError(message(result.error));
		} else toast.show(message(result.error), "danger");
	}

	const spinner = (on: boolean) => (on ? SpinnerIcon : undefined);

	if (step === "form") {
		return (
			<ProfileDialog
				open={open}
				onClose={onClose}
				dismissible={!busy}
				title={t("email.changeTitle")}
				description={t("email.intro", { email: profile.email })}
				primary={
					<Button
						type="submit"
						form={formId}
						variant="primary"
						text={sending ? t("email.sending") : t("email.sendCode")}
						leadingIcon={spinner(sending)}
						disabled={sending}
					/>
				}
				secondary={
					<Button
						variant="secondary"
						text={t("email.cancel")}
						onPress={onClose}
						disabled={sending}
					/>
				}
			>
				<form
					id={formId}
					noValidate
					onSubmit={submitForm}
					className="flex flex-col gap-1"
				>
					<Input
						label={t("email.new")}
						type="email"
						autoComplete="off"
						value={email}
						onChange={(event) => {
							setEmail(event.target.value);
							setErrors((current) => ({ ...current, email: undefined }));
						}}
						status={errors.email ? "error" : "default"}
						help={errors.email ?? t("email.newHint")}
						disabled={sending}
					/>
					<Input
						label={t("email.currentPassword")}
						type={showPassword ? "text" : "password"}
						autoComplete="current-password"
						value={password}
						onChange={(event) => {
							setPassword(event.target.value);
							setErrors((current) => ({
								...current,
								currentPassword: undefined,
							}));
						}}
						status={errors.currentPassword ? "error" : "default"}
						help={errors.currentPassword ?? t("email.currentPasswordHint")}
						trailingIcon={showPassword ? EyeClosed : Eye}
						trailingIconLabel={
							showPassword ? t("email.hidePassword") : t("email.showPassword")
						}
						onTrailingIconClick={() => setShowPassword((shown) => !shown)}
						disabled={sending}
					/>
					{lockedMinutes !== null && (
						<p
							role="alert"
							className="flex items-start gap-1 font-body-sm text-text-status-danger"
						>
							<CircleAlert
								aria-hidden="true"
								className="mt-0.5 size-4 shrink-0"
							/>
							{t("email.locked", { minutes: lockedMinutes })}
						</p>
					)}
				</form>
			</ProfileDialog>
		);
	}

	return (
		<ProfileDialog
			open={open}
			onClose={onClose}
			dismissible={!busy}
			title={t("email.codeTitle")}
			description={t("email.codeSent", {
				email: sentTo,
				minutes: CODE_MINUTES,
			})}
			primary={
				<Button
					type="submit"
					form={formId}
					variant="primary"
					text={confirming ? t("email.confirming") : t("email.confirm")}
					leadingIcon={spinner(confirming)}
					disabled={confirming}
				/>
			}
			secondary={
				<Button
					variant="secondary"
					text={t("email.back")}
					onPress={() => setStep("form")}
					disabled={busy}
				/>
			}
		>
			<form
				id={formId}
				noValidate
				onSubmit={submitCode}
				className="flex flex-col gap-3"
			>
				<OtpInput
					label={t("email.code")}
					value={code}
					onChange={(next) => {
						setCode(next);
						setCodeError(null);
					}}
					status={codeError ? "error" : "default"}
					help={codeError ?? undefined}
					disabled={confirming}
				/>
				{waiting ? (
					<p className="text-center font-body-sm text-text-secondary">
						{t("email.resendIn", { time: clock(remaining) })}
					</p>
				) : (
					<p className="text-center font-body-sm text-text-secondary">
						{t("email.notReceived")}{" "}
						<button
							type="button"
							onClick={() => void resend()}
							disabled={busy}
							className="link-colors cursor-pointer font-medium disabled:cursor-not-allowed"
						>
							{t("email.resend")}
						</button>
					</p>
				)}
			</form>
		</ProfileDialog>
	);
}
