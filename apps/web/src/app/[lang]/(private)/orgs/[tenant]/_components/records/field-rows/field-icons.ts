import type { FieldType } from "@planici/schemas";
import {
	CalendarIcon,
	CircleChevronDownIcon,
	CircleDollarSignIcon,
	ClockIcon,
	HashIcon,
	IdCardIcon,
	type LucideIcon,
	MailIcon,
	MapPinIcon,
	PhoneIcon,
	TextAlignStartIcon,
	ToggleRightIcon,
	TypeIcon,
	UserIcon,
} from "lucide-react";

// one icon per field type, decorative (SPEC-0017 R6)
export const FIELD_ICONS: Record<FieldType, LucideIcon> = {
	text: TypeIcon,
	long_text: TextAlignStartIcon,
	number: HashIcon,
	date: CalendarIcon,
	yes_no: ToggleRightIcon,
	select: CircleChevronDownIcon,
	email: MailIcon,
	phone: PhoneIcon,
	cpf: IdCardIcon,
	full_name: UserIcon,
	address: MapPinIcon,
	duration: ClockIcon,
	money: CircleDollarSignIcon,
};
