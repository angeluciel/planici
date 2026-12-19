// The pt-BR copy of SPEC-0011 §8, by its key, for the tests. The keys are new,
// so the messages of @planici/i18n do not hold them yet: the tests carry the
// spec's text, and the implementation has to produce it. Existing keys
// (`validation.unexpected`, `validation.email.required`...) are read from the
// real messages with tValidation instead.

export const PT = {
	"profile.nav.back": "Voltar ao app",
	"profile.nav.title": "Perfil",
	"profile.nav.subtitle": "Seus dados de conta, segurança e preferências.",
	"profile.nav.account": "Conta",
	"profile.nav.accountHint": "Dados pessoais e e-mail.",
	"profile.nav.preferences": "Preferências",
	"profile.nav.preferencesHint": "Aparência e formato de hora.",
	"profile.loading": "Carregando seu perfil…",
	"profile.error": "Não foi possível carregar seu perfil.",
	"profile.retry": "Tentar novamente",
	"profile.personal.title": "Dados pessoais",
	"profile.personal.subtitle":
		"Como você aparece para a sua equipe e nos e-mails do Planici.",
	"profile.personal.name": "Nome",
	"profile.personal.surname": "Sobrenome",
	"profile.personal.slug": "Apelido",
	"profile.personal.editTitle": "Editar dados pessoais",
	"profile.personal.cancel": "Cancelar",
	"profile.personal.save": "Salvar",
	"profile.personal.saving": "Salvando",
	"profile.toast.saved": "Dados atualizados.",
	"profile.createdAt": "Conta criada em",
	"profile.validation.max80": "Use no máximo 80 caracteres.",
	"profile.validation.max48": "Use no máximo 48 caracteres.",
	"profile.email.title": "E-mail",
	"profile.email.googleOnly":
		"Sua conta é gerenciada pela Google. Para trocar o e-mail, saia da conta e crie uma senha em “Esqueci minha senha”.",
	"profile.phone.title": "Telefone",
	"profile.phone.empty": "Não informado",
	"profile.phone.country": "País",
	"profile.phone.number": "Número",
	"profile.phone.remove": "Remover telefone",
	"profile.phone.savedToast": "Telefone salvo.",
	"profile.phone.removedToast": "Telefone removido.",
	"profile.validation.phoneInvalid":
		"Informe um telefone válido para o país escolhido.",
	"profile.email.changeTitle": "Trocar e-mail",
	"profile.email.new": "Novo e-mail",
	"profile.email.currentPassword": "Senha atual",
	"profile.email.cancel": "Cancelar",
	"profile.email.sendCode": "Enviar código",
	"profile.email.sending": "Enviando",
	"profile.email.codeTitle": "Confirme o novo e-mail",
	"profile.email.code": "Código",
	"profile.email.resend": "Enviar outro código",
	"profile.email.back": "Voltar",
	"profile.email.confirm": "Confirmar",
	"profile.email.confirming": "Confirmando",
	"profile.email.changedToast":
		"E-mail trocado. Use o novo e-mail para entrar.",
	"profile.validation.emailTaken": "Esse e-mail já está em uso.",
	"profile.validation.passwordWrong": "Senha incorreta.",
	"profile.validation.codeExpired": "Esse código expirou. Peça outro.",
	"profile.language.title": "Língua preferida",
	"profile.language.ptBR": "Português (Brasil)",
	"profile.language.enUS": "English (US)",
	"profile.preferences.title": "Preferências",
	"profile.appearance.title": "Aparência",
	"profile.appearance.system": "Sistema",
	"profile.appearance.light": "Claro",
	"profile.appearance.dark": "Escuro",
	"profile.timeFormat.title": "Formato de hora",
	"profile.timeFormat.auto": "Automático",
	"profile.timeFormat.h24": "24 horas",
	"profile.timeFormat.h12": "12 horas",
	"profile.timeFormat.savedToast": "Formato de hora salvo.",
	"validation.currentPassword.required": "Informe sua senha atual.",
} as const;

export const intro = (email: string) =>
	`Seu e-mail atual (${email}) continua valendo até você confirmar o código que vamos mandar para o novo endereço.`;

export const codeSent = (email: string, minutes = 15) =>
	`Mandamos um código de 6 dígitos para ${email}. Ele vale por ${minutes} minutos.`;

export const resendIn = (time: string) =>
	`Não recebeu? Você pode pedir outro código em ${time}`;

export const resendNow = "Não recebeu? Enviar outro código";

export const resentToast = (email: string) =>
	`Mandamos um novo código para ${email}.`;

export const locked = (minutes: number) =>
	`Muitas tentativas com a senha errada. Tente de novo em ${minutes} minutos.`;

export const codeWrong = (count: number) =>
	`Código incorreto. Você tem mais ${count} ${count === 1 ? "tentativa" : "tentativas"}.`;

export const EN = {
	"profile.nav.title": "Profile",
	"profile.personal.title": "Personal details",
	"profile.personal.name": "First name",
	"profile.personal.surname": "Last name",
	"profile.personal.slug": "Nickname",
} as const;
