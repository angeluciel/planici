-- SPEC-0002 §3.4 "Fields saved before v1.43": the one-time change that ships with
-- the plural forms of the protected-terms list. Every unprotected custom field of a
-- "label check" type whose label contains one of the plurals added in v1.43 is turned
-- protected, in every tenant, archived templates and older-version-only fields included
-- (R15 exception, §9 Q28-Q30). Each changed template's revision goes up by 1, once.
-- No version, option, record or answer is touched; updated_at is left as it is (plan,
-- Decisions 3). Running it again changes nothing.

-- SQL twin of textKey (packages/schemas/src/forms/text-key.ts) for Latin text: NFD,
-- combining marks U+0300-U+036F removed, lower case, then trimmed and runs of
-- whitespace collapsed to one space. Whitespace is the set JavaScript's \s matches,
-- not Postgres's locale-dependent class (plan, Persistence 1).
CREATE FUNCTION planici_label_key(label text) RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
	SELECT regexp_replace(
		regexp_replace(
			lower(regexp_replace(normalize(label, NFD), '[\u0300-\u036F]', '', 'g')),
			'^[\u0009-\u000D\u0020\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+|[\u0009-\u000D\u0020\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+$', '', 'g'
		),
		'[\u0009-\u000D\u0020\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+', ' ', 'g'
	);
$$;
--> statement-breakpoint
CREATE FUNCTION planici_protect_plural_labels() RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
	WITH plural(key) AS (VALUES
		('cpfs'),
		('rgs'),
		('cnhs'),
		('cartoes sus'),
		('passaportes'),
		('titulos de eleitor'),
		('documentos'),
		('enderecos'),
		('ceps'),
		('telefones'),
		('celulares'),
		('whatsapps'),
		('e-mails'),
		('emails'),
		('nascimentos'),
		('sexos'),
		('generos'),
		('racas'),
		('cores'),
		('etnias'),
		('nome das maes'),
		('nomes das maes'),
		('filiacoes'),
		('diagnosticos'),
		('doencas'),
		('cids'),
		('medicamentos'),
		('medicacoes'),
		('remedios'),
		('alergias'),
		('sintomas'),
		('queixas'),
		('anamneses'),
		('prontuarios'),
		('historicos medicos'),
		('cirurgias'),
		('gestacoes'),
		('gravidezes'),
		('deficiencias'),
		('pesos'),
		('alturas'),
		('pressoes'),
		('exames'),
		('tratamentos'),
		('religioes'),
		('crencas'),
		('orientacoes sexuais'),
		('sindicatos'),
		('partidos'),
		('opinioes politicas'),
		('biometrias'),
		('geneticos'),
		('ssns'),
		('passports'),
		('addresses'),
		('phones'),
		('births'),
		('genders'),
		('diagnoses'),
		('medications'),
		('allergies'),
		('symptoms'),
		('religions')
	),
	changed AS (
		UPDATE form_fields f
		SET sensitive = true
		WHERE f.system_key IS NULL
			AND f.sensitive = false
			AND f.type IN ('text', 'long_text', 'number', 'date', 'yes_no', 'select')
			AND EXISTS (
				SELECT 1
				FROM plural p
				-- whole word or phrase: bounded by the ends or by a non letter/digit
				WHERE planici_label_key(f.label) ~ (
					'(^|[^[:alnum:]])'
					|| regexp_replace(p.key, '([.^$*+?()\[\]{}|\\-])', '\\\1', 'g')
					|| '([^[:alnum:]]|$)'
				)
			)
		RETURNING f.form_id
	)
	UPDATE forms
	SET revision = revision + 1
	WHERE id IN (SELECT DISTINCT form_id FROM changed);
END;
$$;
--> statement-breakpoint
SELECT planici_protect_plural_labels();
