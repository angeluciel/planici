/**
 * Application routes with version
 */

const authRoot = 'auth';
const tenantsRoot = 'tenants';
const formsRoot = 'forms';
const clientsRoot = 'clients';
const servicesRoot = 'services';
// a document area, not a collection: `/legal/versions` (SPEC-0013 §7)
const legalRoot = 'legal';

const v1 = 'v1';

export const routesV1 = {
  version: v1,
  auth: {
    root: authRoot,
  },
  tenants: {
    root: tenantsRoot,
  },
  forms: {
    root: formsRoot,
  },
  clients: {
    root: clientsRoot,
  },
  services: {
    root: servicesRoot,
  },
  legal: {
    root: legalRoot,
  },
};
