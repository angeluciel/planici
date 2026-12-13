import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp, type TestContext } from '../setup/test-app.js';
import {
  CLIENT_SYSTEM_FIELDS,
  dbFor,
  formRow,
  formsApi,
  inputsFrom,
  seedForm,
  seedRecord,
  signUpOwner,
  storedValue,
  versionCount,
  type SeedField,
  type SeededForm,
  type Session,
} from '../utils/forms-fixtures.js';

// E-plural: the one-time change of SPEC-0002 section 3.4 ("Fields saved before
// v1.43"), run as the migration runs it: the state before the release is
// seeded straight into the database (sensitive false on a plural label, which
// the api now refuses), the function is called, and the api reads it back.

let ctx: TestContext;
let ana: Session;
let bia: Session;

const db = () => dbFor(ctx.pool);
const asAna = () => formsApi(ctx.app, ana);
const asBia = () => formsApi(ctx.app, bia);

beforeAll(async () => {
  ctx = await createTestApp();
});

beforeEach(async () => {
  await ctx.truncate();
  ana = await signUpOwner(ctx, 'studio-ana');
  bia = await signUpOwner(ctx, 'studio-bia');
});

afterAll(async () => {
  await ctx?.close();
});

type ReadField = {
  id: string;
  label: string;
  sensitive: boolean;
  sensitiveLock: string | null;
  systemKey: string | null;
};

const protectPlurals = () =>
  ctx.pool.query('select planici_protect_plural_labels()');

const seed = (
  versions: SeedField[][],
  extra: {
    session?: Session;
    name?: string;
    status?: 'active' | 'archived';
  } = {},
) =>
  seedForm(db(), {
    tenantId: (extra.session ?? ana).tenantId,
    name: extra.name ?? 'Ficha',
    status: extra.status,
    revision: 1,
    versions,
  });

/** A custom field stored unprotected, as the api could save it before the release. */
const unprotected = (label: string, type = 'long_text'): SeedField => ({
  label,
  type,
  sensitive: false,
});

const fieldsOf = async (form: SeededForm, session: Session = ana) =>
  (await formsApi(ctx.app, session).read(form.id).expect(200)).body
    .fields as ReadField[];

const fieldNamed = (fields: ReadField[], label: string) =>
  fields.find((field) => field.label === label);

const revisionOf = async (form: SeededForm) =>
  (await formRow(ctx.pool, form.id))!.revision;

describe('the one-time change (planici_protect_plural_labels, as the migration runs it)', () => {
  it('AC-0002-113 protects "Alergias" at version 2, keeps the answer "Dipirona" and raises the revision by 1', async () => {
    const version = [...CLIENT_SYSTEM_FIELDS, unprotected('Alergias')];
    const form = await seed([version, version]);
    const record = await seedRecord(db(), {
      form,
      version: 2,
      answers: { Alergias: 'Dipirona' },
    });
    const before = await revisionOf(form);
    expect(fieldNamed(await fieldsOf(form), 'Alergias')).toMatchObject({
      sensitive: false,
    });

    await protectPlurals();

    expect(fieldNamed(await fieldsOf(form), 'Alergias')).toMatchObject({
      sensitive: true,
      sensitiveLock: 'label',
    });
    expect(await formRow(ctx.pool, form.id)).toMatchObject({
      latest_version: 2,
      revision: before + 1,
    });
    expect(await versionCount(ctx.pool, form.id)).toBe(2);
    expect(
      await storedValue(
        ctx.pool,
        { ...record, tenantId: ana.tenantId },
        form.fieldId('Alergias'),
      ),
    ).toBe('Dipirona');
  });

  it('AC-0002-114 the client\'s version read shows "Alergias" protected', async () => {
    const version = [...CLIENT_SYSTEM_FIELDS, unprotected('Alergias')];
    const form = await seed([version, version]);
    await seedRecord(db(), {
      form,
      version: 2,
      answers: { Alergias: 'Dipirona' },
    });

    await protectPlurals();

    const read = await asAna().version(form.id, 2).expect(200);
    expect(
      fieldNamed(read.body.fields as ReadField[], 'Alergias'),
    ).toMatchObject({
      sensitive: true,
      sensitiveLock: 'label',
    });
  });

  it('AC-0002-115 protects "Medicamentos em uso" that exists only in version 1', async () => {
    const form = await seed([
      [...CLIENT_SYSTEM_FIELDS, unprotected('Medicamentos em uso')],
      [...CLIENT_SYSTEM_FIELDS, unprotected('Objetivo', 'text')],
    ]);
    await seedRecord(db(), {
      form,
      version: 1,
      answers: { 'Medicamentos em uso': 'Dipirona' },
    });

    await protectPlurals();

    const read = await asAna().version(form.id, 1).expect(200);
    expect(
      fieldNamed(read.body.fields as ReadField[], 'Medicamentos em uso'),
    ).toMatchObject({ sensitive: true, sensitiveLock: 'label' });
    const latest = await fieldsOf(form);
    expect(fieldNamed(latest, 'Medicamentos em uso')).toBeUndefined();
    expect(fieldNamed(latest, 'Objetivo')).toMatchObject({ sensitive: false });
  });

  it('AC-0002-116 protects "Cirurgias" in an active template of studio-ana and an archived one of studio-bia, each read by its own tenant', async () => {
    const fields = [...CLIENT_SYSTEM_FIELDS, unprotected('Cirurgias', 'text')];
    const anaForm = await seed([fields], { session: ana, name: 'Ficha Ana' });
    const biaForm = await seed([fields], {
      session: bia,
      name: 'Ficha Bia',
      status: 'archived',
    });

    await protectPlurals();

    expect(fieldNamed(await fieldsOf(anaForm, ana), 'Cirurgias')).toMatchObject(
      {
        sensitive: true,
      },
    );
    expect(fieldNamed(await fieldsOf(biaForm, bia), 'Cirurgias')).toMatchObject(
      {
        sensitive: true,
      },
    );
    // tenant isolation: studio-ana cannot read studio-bia's template
    await asAna().read(biaForm.id).expect(404);
    await asBia().read(anaForm.id).expect(404);
  });

  it('AC-0002-117 leaves client.phone "Telefones" and "Hobby" unprotected and the revision unchanged', async () => {
    const form = await seed([
      [
        CLIENT_SYSTEM_FIELDS[0]!,
        CLIENT_SYSTEM_FIELDS[1]!,
        { ...CLIENT_SYSTEM_FIELDS[2]!, label: 'Telefones' },
        unprotected('Hobby', 'text'),
      ],
    ]);
    const before = await revisionOf(form);

    await protectPlurals();

    const fields = await fieldsOf(form);
    expect(fieldNamed(fields, 'Telefones')).toMatchObject({
      systemKey: 'client.phone',
      sensitive: false,
    });
    expect(fieldNamed(fields, 'Hobby')).toMatchObject({ sensitive: false });
    expect(await revisionOf(form)).toBe(before);
  });

  it('AC-0002-118 rejects a save sent with the revision read before the change with 409 form.revision-conflict', async () => {
    const form = await seed([
      [...CLIENT_SYSTEM_FIELDS, unprotected('Alergias')],
    ]);
    const opened = (await asAna().read(form.id).expect(200)).body;

    await protectPlurals();

    const current = (await asAna().read(form.id).expect(200)).body;
    const response = await asAna().update(form.id, {
      revision: opened.revision,
      fields: inputsFrom(current.fields),
    });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: 'form.revision-conflict',
      field: 'revision',
    });
  });

  it('a second run changes no field and no revision', async () => {
    const withPlural = [...CLIENT_SYSTEM_FIELDS, unprotected('Alergias')];
    const form = await seed([withPlural]);
    const other = await seed(
      [[...CLIENT_SYSTEM_FIELDS, unprotected('Hobby', 'text')]],
      {
        name: 'Outra',
      },
    );

    await protectPlurals();
    const fieldsAfterFirst = await fieldsOf(form);
    const revisions = [await revisionOf(form), await revisionOf(other)];
    expect(fieldNamed(fieldsAfterFirst, 'Alergias')).toMatchObject({
      sensitive: true,
    });
    expect(revisions[0]).toBe(2);

    await protectPlurals();

    expect(await fieldsOf(form)).toEqual(fieldsAfterFirst);
    expect([await revisionOf(form), await revisionOf(other)]).toEqual(
      revisions,
    );
  });

  it('protects labels written in upper case, without accents, decomposed (NFD) and with a no-break space', async () => {
    const labels = [
      'ALERGIAS',
      'medicacoes',
      'Medicações'.normalize('NFD'),
      'Orientações\u00A0sexuais', // no-break space
      ' Nomes das\u3000mães ', // ideographic space
    ];
    const form = await seed([
      [
        ...CLIENT_SYSTEM_FIELDS,
        ...labels.map((label) => unprotected(label, 'text')),
        unprotected('Hobby', 'text'),
      ],
    ]);

    await protectPlurals();

    const fields = await fieldsOf(form);
    for (const label of labels) {
      const stored = fields.find((field) => field.id === form.fieldId(label));
      expect(stored, JSON.stringify(label)).toMatchObject({
        sensitive: true,
        sensitiveLock: 'label',
      });
    }
    expect(fieldNamed(fields, 'Hobby')).toMatchObject({ sensitive: false });
  });
});
