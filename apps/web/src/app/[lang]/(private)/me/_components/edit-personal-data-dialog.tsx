"use client";

import { type Profile, UpdateProfileSchema } from "@planici/schemas";
import { useTranslations } from "next-intl";
import { type FormEvent, useId, useState } from "react";
import { Button } from "@/components/ui/actions/button";
import { SpinnerIcon } from "@/components/ui/feedback/spinner-icon";
import { useToast } from "@/components/ui/feedback/toast";
import { Input } from "@/components/ui/inputs/input";
import { usePathname, useRouter } from "@/i18n/navigation";
import { updateProfile } from "@/lib/api/profile";
import { isSignedOut } from "@/lib/api/signed-out";
import { useRequiredProfile } from "@/lib/profile";
import { ProfileDialog } from "./profile-dialog";
import { useProfileMessage } from "./profile-messages";

type Field = "name" | "surname" | "slug";
type Errors = Partial<Record<Field, string>>;

const FIELDS: readonly Field[] = ["name", "surname", "slug"];

function fieldOf(key: string, field?: string): Field | null {
	const named = key.split(".")[0];
	if (FIELDS.includes(named as Field)) return named as Field;
	return FIELDS.includes(field as Field) ? (field as Field) : null;
}

// "Editar dados pessoais" (SPEC-0011 §4.2). The parent mounts it with a new key
// per opening, so it always starts from the stored values.
export function EditPersonalDataDialog({
	open,
	onClose,
	profile,
}: Readonly<{ open: boolean; onClose: () => void; profile: Profile }>) {
	const t = useTranslations("profile");
	const message = useProfileMessage();
	const toast = useToast();
	const router = useRouter();
	const pathname = usePathname();
	const { setProfile } = useRequiredProfile();
	const formId = useId();
	const [values, setValues] = useState<Record<Field, string>>({
		name: profile.name,
		surname: profile.surname,
		slug: profile.slug,
	});
	const [errors, setErrors] = useState<Errors>({});
	const [saving, setSaving] = useState(false);

	function change(field: Field, value: string) {
		setValues((current) => ({ ...current, [field]: value }));
		setErrors((current) => ({ ...current, [field]: undefined }));
	}

	async function submit(event: FormEvent) {
		event.preventDefault();
		if (saving) return;

		const parsed = UpdateProfileSchema.safeParse(values);
		if (!parsed.success) {
			const found: Errors = {};
			for (const issue of parsed.error.issues) {
				const field = fieldOf(issue.message, String(issue.path[0]));
				if (field && !found[field]) found[field] = message(issue.message);
			}
			setErrors(found);
			return;
		}

		setSaving(true);
		const result = await updateProfile(parsed.data);
		setSaving(false);

		if (result.ok) {
			setProfile(result.profile);
			toast.show(t("toast.saved"));
			onClose();
			return;
		}
		if (isSignedOut(result.error)) {
			router.replace({ pathname: "/login", query: { next: pathname } });
			return;
		}
		const field = fieldOf(result.error, result.field);
		if (field) setErrors({ [field]: message(result.error) });
		else toast.show(message(result.error), "danger");
	}

	return (
		<ProfileDialog
			open={open}
			onClose={onClose}
			dismissible={!saving}
			title={t("personal.editTitle")}
			primary={
				<Button
					type="submit"
					form={formId}
					variant="primary"
					text={saving ? t("personal.saving") : t("personal.save")}
					leadingIcon={saving ? SpinnerIcon : undefined}
					disabled={saving}
				/>
			}
			secondary={
				<Button
					variant="secondary"
					text={t("personal.cancel")}
					onPress={onClose}
					disabled={saving}
				/>
			}
		>
			<form
				id={formId}
				noValidate
				onSubmit={submit}
				className="flex flex-col gap-1"
			>
				<div className="flex flex-col gap-1">
					<Input
						label={t("personal.name")}
						value={values.name}
						autoComplete="given-name"
						onChange={(event) => change("name", event.target.value)}
						status={errors.name ? "error" : "default"}
						help={errors.name}
						disabled={saving}
					/>
					<Input
						label={t("personal.surname")}
						value={values.surname}
						autoComplete="family-name"
						onChange={(event) => change("surname", event.target.value)}
						status={errors.surname ? "error" : "default"}
						help={errors.surname}
						disabled={saving}
					/>
				</div>
				<Input
					label={t("personal.slug")}
					value={values.slug}
					autoComplete="off"
					autoCapitalize="none"
					spellCheck={false}
					onChange={(event) => change("slug", event.target.value)}
					status={errors.slug ? "error" : "default"}
					help={errors.slug}
					disabled={saving}
				/>
				{!errors.slug && (
					<p className="font-body-caption text-text-secondary">
						{t("personal.slugHint")}
					</p>
				)}
			</form>
		</ProfileDialog>
	);
}
