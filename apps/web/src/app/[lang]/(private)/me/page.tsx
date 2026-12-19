"use client";

import { useWideNav } from "@/hooks/use-media-query";
import { PersonalData } from "./_components/personal-data";
import { CategoryList } from "./_components/profile-nav";

// /@me: "Conta" has one item, so wide screens show "Dados pessoais" directly;
// phones get the list of categories (SPEC-0011 §4.1 step 4).
export default function ProfilePage() {
	return useWideNav() ? <PersonalData /> : <CategoryList />;
}
