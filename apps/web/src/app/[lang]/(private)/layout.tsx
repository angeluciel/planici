// No "use client": the provider below is the client boundary.
import { ProfileProvider } from "@/lib/profile";

// SPEC-0011 §11 "Profile store": one copy of the account's Profile above both
// the organizations and the profile pages, so the account menu, the Agenda and
// the profile pages show the same e-mail, theme and time format.
export default function PrivateLayout({
	children,
}: Readonly<{ children: React.ReactNode }>) {
	return <ProfileProvider>{children}</ProfileProvider>;
}
