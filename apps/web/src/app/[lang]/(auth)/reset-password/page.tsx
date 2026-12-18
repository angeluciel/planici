import { AuthPage } from "../_components/auth-page";
import ResetPasswordForm from "./_components/reset-password-form";

export default async function ResetPasswordPage({
	searchParams,
}: Readonly<{
	searchParams: Promise<{ token?: string | string[] }>;
}>) {
	const { token } = await searchParams;

	return (
		<AuthPage>
			<ResetPasswordForm
				token={typeof token === "string" && token ? token : null}
			/>
		</AuthPage>
	);
}
