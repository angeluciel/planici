"use client";

import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence } from "motion/react";
import { useTranslations } from "next-intl";
import { type ReactNode, useRef, useState } from "react";
import { Button } from "@/components/ui/actions/button";
import { SpinnerIcon } from "@/components/ui/feedback/spinner-icon";
import { useToast } from "@/components/ui/feedback/toast";
import { Input } from "@/components/ui/inputs/input";
import { Dialog } from "@/components/ui/overlays/dialog";
import {
	deleteClient,
	inactivateClient,
	reactivateClient,
} from "@/lib/api/clients";

export type ClientTarget = {
	id: string;
	name: string;
	status: "active" | "inactive";
	hasHistory: boolean;
};

export type ClientBusy = {
	id: string;
	action: "inactivate" | "reactivate" | "delete";
} | null;

// What a caller learns after an action: the client's status changed, it was
// deleted, a 409 `client.has-history` came back, or a 409
// `client.status-unchanged` did (the caller reloads its copy of the client).
export type ClientEvent = "status" | "deleted" | "history" | "stale";

// Inactivate (with its confirmation), reactivate and delete (with the typed
// name) of SPEC-0004 §4.4 and §4.5, shared by the client's page and the wide
// list (SPEC-0018 R7, plan P-3). Every outcome invalidates the client list.
// `dialog` holds the open confirmation or delete dialog: render it once.
export function useClientActions(
	onEvent?: (event: ClientEvent, target: ClientTarget) => void,
) {
	const t = useTranslations("clients");
	const tCommon = useTranslations("common");
	const toast = useToast();
	const queryClient = useQueryClient();
	const [busy, setBusy] = useState<ClientBusy>(null);
	const [open, setOpen] = useState<{
		kind: "inactivate" | "delete";
		target: ClientTarget;
	} | null>(null);
	const [typed, setTyped] = useState("");
	const busyRef = useRef<ClientBusy>(null);
	const latest = useRef(onEvent);
	latest.current = onEvent;

	const start = (next: NonNullable<ClientBusy>) => {
		busyRef.current = next;
		setBusy(next);
	};
	const stop = () => {
		busyRef.current = null;
		setBusy(null);
	};
	const close = () => {
		setOpen(null);
		setTyped("");
	};
	const settle = (event: ClientEvent, target: ClientTarget) => {
		void queryClient.invalidateQueries({ queryKey: ["clients"] });
		latest.current?.(event, target);
	};

	async function changeStatus(
		target: ClientTarget,
		action: "inactivate" | "reactivate",
	) {
		if (busyRef.current) return;
		start({ id: target.id, action });
		const result =
			action === "inactivate"
				? await inactivateClient(target.id)
				: await reactivateClient(target.id);
		stop();

		if (result.ok) {
			close();
			toast.show(
				t(action === "inactivate" ? "toast.inactivated" : "toast.reactivated"),
			);
			settle("status", target);
		} else if (result.error === "client.status-unchanged") {
			close();
			toast.show(t("status.unchanged"));
			settle("stale", target);
		} else {
			// the confirmation stays open, to try again or cancel (SPEC-0020 R11)
			toast.show(t(`${action}.error`), "danger");
		}
	}

	async function remove(target: ClientTarget) {
		if (busyRef.current) return;
		start({ id: target.id, action: "delete" });
		const result = await deleteClient(target.id, {
			confirmName: typed.trim(),
		});
		stop();

		if (result.ok) {
			close();
			toast.show(t("toast.deleted"));
			settle("deleted", target);
		} else if (result.error === "client.has-history") {
			close();
			settle("history", target);
		} else {
			toast.show(t("delete.error"), "danger");
		}
	}

	const requestInactivate = (target: ClientTarget) =>
		setOpen({ kind: "inactivate", target });
	const reactivate = (target: ClientTarget) =>
		changeStatus(target, "reactivate");
	const requestDelete = (target: ClientTarget) => {
		setTyped("");
		setOpen({ kind: "delete", target });
	};

	let openDialog: ReactNode = null;
	if (open) {
		const { kind, target } = open;
		const name = target.name;
		const working = busy !== null;
		const cancel = (
			<Button
				variant="subtle"
				text={tCommon("cancel")}
				className="w-auto"
				disabled={working}
				onPress={close}
			/>
		);
		openDialog =
			kind === "inactivate" ? (
				<Dialog
					key={`${kind}:${target.id}`}
					open
					dismissible={!working}
					onClose={close}
					title={t("inactivate.confirm", { name })}
					closeLabel={tCommon("close")}
					footer={
						<>
							{cancel}
							<Button
								variant="primary"
								text={
									busy?.action === "inactivate"
										? t("inactivate.inProgress")
										: t("inactivate.confirmButton")
								}
								className="w-auto"
								leadingIcon={
									busy?.action === "inactivate" ? SpinnerIcon : undefined
								}
								disabled={working}
								aria-busy={busy?.action === "inactivate"}
								onPress={() => void changeStatus(target, "inactivate")}
							/>
						</>
					}
				/>
			) : (
				<Dialog
					key={`${kind}:${target.id}`}
					open
					dismissible={!working}
					onClose={close}
					title={t("delete.confirm", { name })}
					closeLabel={tCommon("close")}
					footer={
						<>
							{cancel}
							<Button
								variant="danger"
								text={
									busy?.action === "delete"
										? t("delete.inProgress")
										: t("delete.action")
								}
								className="w-auto"
								leadingIcon={
									busy?.action === "delete" ? SpinnerIcon : undefined
								}
								disabled={typed.trim() !== name || working}
								aria-busy={busy?.action === "delete"}
								onPress={() => void remove(target)}
							/>
						</>
					}
				>
					<Input
						label={t("delete.confirmLabel")}
						value={typed}
						disabled={working}
						autoComplete="off"
						onChange={(event) => setTyped(event.target.value)}
					/>
				</Dialog>
			);
	}

	// keeps a closed dialog on the page until its exit ends
	const dialog = <AnimatePresence>{openDialog}</AnimatePresence>;

	return { busy, requestInactivate, reactivate, requestDelete, dialog };
}
