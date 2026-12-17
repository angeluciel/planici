"use client";

import {
	AppointmentCreateRequestSchema,
	type AppointmentResponse,
	type ClientSummary,
	type ServiceSummary,
} from "@planici/schemas";
import { useQueryClient } from "@tanstack/react-query";
import { useIsPresent } from "motion/react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
	Controller,
	type FieldErrors,
	type Resolver,
	useForm,
} from "react-hook-form";
import { Button } from "@/components/ui/actions/button";
import { useToast } from "@/components/ui/feedback/toast";
import { DatePicker } from "@/components/ui/inputs/date-picker";
import { Textarea } from "@/components/ui/inputs/textarea";
import { Dialog } from "@/components/ui/overlays/dialog";
import {
	formatTimeInput,
	formatTypedTime,
	formInstants,
	parseTimeInput,
	suggestEnd,
} from "@/lib/agenda/instants";
import { useTimeFormat } from "@/lib/agenda/time-format";
import { createAppointment } from "@/lib/api/appointments";
import { type DateParts, dateOf, isEmptyDate, partsOf } from "@/lib/date-parts";
import { ClientPicker } from "./client-picker";
import type { Preview } from "./day-column";
import { ServicePicker } from "./service-picker";
import { TextField } from "./text-field";
import { useConflictCheck } from "./use-conflict-check";
import { pickerKey } from "./use-picker-list";

export type NewAppointmentStart = { date: string; startMinutes?: number };

type Values = {
	client: ClientSummary | null;
	service: ServiceSummary | null;
	date: DateParts;
	start: string;
	end: string;
	notes: string;
};

type Failure = { type: string; message: string };

const failure = (message: string): Failure => ({ type: "validation", message });

type Failures = Record<string, Failure>;

// The typed date and times, read; null when they are not a date or a time.
type When = {
	date: ReturnType<typeof dateOf>;
	start: ReturnType<typeof parseTimeInput>;
	end: ReturnType<typeof parseTimeInput>;
};

// 4.2 step 10: client, service, date, start and end are filled in and the end
// differs from the start; each failing field names its message.
function fieldFailures(values: Values, { date, start, end }: When): Failures {
	const errors: Failures = {};
	if (!values.client) errors.client = failure("appointmentClient.required");
	if (!values.service) errors.service = failure("appointmentService.required");

	if (isEmptyDate(values.date))
		errors.date = failure("appointmentDate.required");
	else if (!date) errors.date = failure("appointmentStart.invalid");

	if (!values.start.trim()) errors.start = failure("appointmentTime.required");
	else if (start === null) errors.start = failure("appointmentStart.invalid");

	if (!values.end.trim()) errors.end = failure("appointmentEnd.required");
	else if (end === null) errors.end = failure("appointmentEnd.invalid");
	else if (end === start) errors.end = failure("appointmentEnd.sameAsStart");

	return errors;
}

// The rest of the contract (the 24-hour limit) is the shared schema's.
function contractFailures(
	values: Values,
	{ date, start, end }: When,
): Failures {
	if (!date || start === null || end === null) return {};

	const instants = formInstants({ date, start, end });
	const parsed = AppointmentCreateRequestSchema.safeParse({
		clientId: values.client?.id,
		serviceId: values.service?.id,
		startsAt: instants?.startsAt,
		endsAt: instants?.endsAt,
		notes: values.notes,
	});
	if (parsed.success) return {};

	const issue = parsed.error.issues[0];
	if (issue?.path[0] === "notes")
		return { notes: failure("appointmentNotes.invalid") };
	return { end: failure(issue?.message ?? "appointmentDuration.invalid") };
}

const resolver: Resolver<Values> = (values) => {
	const when: When = {
		date: dateOf(values.date),
		start: parseTimeInput(values.start),
		end: parseTimeInput(values.end),
	};
	let errors = fieldFailures(values, when);
	if (Object.keys(errors).length === 0) errors = contractFailures(values, when);

	if (Object.keys(errors).length > 0) {
		return { values: {}, errors: errors as FieldErrors<Values> };
	}
	return { values, errors: {} };
};

// Places the colon of Início and Fim as digits are typed or erased (4.2 step 4),
// keeping the cursor after the same digit.
function formatTimeField(input: HTMLInputElement) {
	const text = formatTypedTime(input.value);
	if (text === input.value) return;
	const before = input.value.slice(0, input.selectionStart ?? undefined);
	const digits = before.replace(/\D/g, "").length;
	input.value = text;
	let cursor = 0;
	for (let left = digits; left > 0 && cursor < text.length; cursor++) {
		if (text[cursor] !== ":") left--;
	}
	input.setSelectionRange(cursor, cursor);
}

// The new appointment dialog over /agenda (SPEC-0014 4.2).
export function NewAppointmentDialog({
	initial,
	onClose,
	onCreated,
	onPreview,
}: Readonly<{
	initial: NewAppointmentStart;
	onClose: () => void;
	onCreated: (appointment: AppointmentResponse) => void;
	// the block the agenda draws for the time typed so far (step 7)
	onPreview: (preview: Preview | null) => void;
}>) {
	const t = useTranslations("appointments");
	const tValidation = useTranslations("validation");
	const tCommon = useTranslations("common");
	const time = useTimeFormat();
	const toast = useToast();
	const client = useQueryClient();
	const { tenant } = useParams<{ tenant: string }>();
	const formId = useId();
	const conflictId = useId();

	const form = useForm<Values>({
		defaultValues: {
			client: null,
			service: null,
			date: partsOf(initial.date),
			start:
				initial.startMinutes === undefined
					? ""
					: formatTimeInput(initial.startMinutes),
			end: "",
			notes: "",
		},
		resolver,
		mode: "onSubmit",
		reValidateMode: "onChange",
	});
	const { control, register, setValue, setError, clearErrors } = form;
	const values = form.watch();
	const errors = form.formState.errors;

	const [sending, setSending] = useState(false);
	// remounts a picker whose choice the server refused, so its text is cleared too
	const [pickerResets, setPickerResets] = useState({ client: 0, service: 0 });
	const endEdited = useRef(false);

	const date = dateOf(values.date);
	const startMinutes = parseTimeInput(values.start);
	const endMinutes = parseTimeInput(values.end);
	const instants = useMemo(
		() =>
			date !== null && startMinutes !== null && endMinutes !== null
				? formInstants({ date, start: startMinutes, end: endMinutes })
				: null,
		[date, startMinutes, endMinutes],
	);
	const range = useMemo(
		() =>
			instants
				? { startsAt: instants.startsAt, endsAt: instants.endsAt }
				: null,
		[instants],
	);
	const conflict = useConflictCheck(range);
	const taken = conflict.overlap !== null;

	// 4.2 step 5: Fim is Início plus the service's duration, until Fim was changed
	const service = values.service;
	useEffect(() => {
		if (endEdited.current || !service || startMinutes === null) return;
		const suggested = suggestEnd(startMinutes, service.durationMinutes);
		setValue("end", formatTimeInput(suggested.minutes), {
			shouldValidate: form.formState.isSubmitted,
		});
	}, [service, startMinutes, setValue, form.formState.isSubmitted]);

	const startsAt = range?.startsAt;
	const endsAt = range?.endsAt;
	// cleared as the dialog starts to leave; from then on the preview belongs to
	// the dialog that may already have opened after it
	const open = useIsPresent();
	useEffect(() => {
		if (!open) return;
		onPreview(startsAt && endsAt ? { startsAt, endsAt, taken } : null);
	}, [open, startsAt, endsAt, taken, onPreview]);
	useEffect(() => {
		if (!open) return;
		return () => onPreview(null);
	}, [open, onPreview]);

	const message = (field: keyof Values) => {
		const key = errors[field]?.message;
		return key ? tValidation(key as never) : undefined;
	};

	function refuse(field: "client" | "service", key: string) {
		setValue(field, null);
		setPickerResets((current) => ({ ...current, [field]: current[field] + 1 }));
		setError(field, failure(key));
		// the next time the picker opens it lists again, not from what it held
		client.removeQueries({
			queryKey: pickerKey(field === "client" ? "clients" : "services", tenant),
		});
	}

	const submit = form.handleSubmit(async (data) => {
		const day = dateOf(data.date);
		const start = parseTimeInput(data.start);
		const end = parseTimeInput(data.end);
		const times =
			day && start !== null && end !== null
				? formInstants({ date: day, start, end })
				: null;
		if (!data.client || !data.service || !times) return;

		setSending(true);
		const result = await createAppointment({
			clientId: data.client.id,
			serviceId: data.service.id,
			startsAt: times.startsAt,
			endsAt: times.endsAt,
			...(data.notes ? { notes: data.notes } : {}),
		});
		setSending(false);

		if (result.ok) {
			toast.show(t("toast.created"));
			onCreated(result.appointment);
			return;
		}
		switch (result.error) {
			case "client.inactive":
			case "client.not-found":
				refuse("client", result.error);
				return;
			case "service.inactive":
			case "service.not-found":
				refuse("service", result.error);
				return;
			case "appointment.conflict": {
				// 4.2 step 12: name what is in the way, else say it generally
				const overlap = await conflict.reload();
				if (!overlap) setError("start", failure("appointment.conflict"));
				return;
			}
			default:
				toast.show(t("create.error"), "danger");
		}
	});

	const start = register("start");
	const end = register("end");
	const endNextDay =
		startMinutes !== null && endMinutes !== null && endMinutes < startMinutes;

	return (
		// The agenda stays available behind it, and only Voltar, the close control
		// and Escape close it, never a press on the agenda (4.2 step 15).
		<Dialog
			open
			width="sm"
			modal={false}
			dismissOnBackdrop={false}
			onClose={onClose}
			dismissible={!sending}
			title={t("new.title")}
			closeLabel={tCommon("close")}
			footer={
				<>
					<Button
						variant="secondary"
						text={tCommon("back")}
						onPress={onClose}
						disabled={sending}
						className="w-auto"
					/>
					<Button
						type="submit"
						form={formId}
						variant="primary"
						text={sending ? t("form.saving") : t("form.submit")}
						disabled={sending || taken}
						className="w-auto"
					/>
				</>
			}
		>
			<form
				id={formId}
				noValidate
				onSubmit={submit}
				className="flex flex-col gap-1"
			>
				<Controller
					control={control}
					name="client"
					render={({ field }) => (
						<ClientPicker
							key={pickerResets.client}
							value={field.value}
							error={message("client")}
							onChange={(next) => {
								field.onChange(next);
								clearErrors("client");
							}}
						/>
					)}
				/>
				<Controller
					control={control}
					name="service"
					render={({ field }) => (
						<ServicePicker
							key={pickerResets.service}
							value={field.value}
							error={message("service")}
							onChange={(next) => {
								field.onChange(next);
								clearErrors("service");
							}}
						/>
					)}
				/>
				<Controller
					control={control}
					name="date"
					render={({ field }) => (
						<DatePicker
							ref={field.ref}
							label={`${t("form.date")} *`}
							defaultValue={field.value}
							error={message("date")}
							disabled={sending}
							onChange={(next) => {
								// not field.onChange: it would validate again, and swap one
								// message for another while the date is typed (SPEC-0023 §4 step 10)
								setValue("date", next, { shouldDirty: true });
								clearErrors("date");
							}}
						/>
					)}
				/>
				<div className="grid grid-cols-2 gap-x-3">
					<TextField
						label={`${t("form.start")} *`}
						inputMode="numeric"
						autoComplete="off"
						error={message("start")}
						invalid={taken}
						describedBy={taken ? conflictId : undefined}
						placeholder={t("form.timePlaceholder")}
						{...start}
						onChange={(event) => {
							formatTimeField(event.target);
							return start.onChange(event);
						}}
					/>
					<TextField
						label={`${t("form.end")} *`}
						labelNote={endNextDay ? t("form.endNextDay") : undefined}
						inputMode="numeric"
						autoComplete="off"
						error={message("end")}
						invalid={taken}
						describedBy={taken ? conflictId : undefined}
						placeholder={t("form.timePlaceholder")}
						{...end}
						onChange={(event) => {
							endEdited.current = true;
							formatTimeField(event.target);
							return end.onChange(event);
						}}
					/>
				</div>
				{conflict.overlap && (
					<p
						id={conflictId}
						role="alert"
						className="-mt-3 pb-1 font-body-sm font-medium text-text-status-danger"
					>
						{tValidation("appointment.conflictWith", {
							service: conflict.overlap.service.name,
							start: time.clock(conflict.overlap.startsAt),
							end: time.clock(conflict.overlap.endsAt),
						})}
					</p>
				)}
				<Textarea
					label={t("form.notes")}
					placeholder={t("form.notesPlaceholder")}
					maxLength={2000}
					rows={3}
					className="min-w-0"
					status={errors.notes ? "error" : "default"}
					help={message("notes")}
					{...register("notes")}
				/>
			</form>
		</Dialog>
	);
}
