import { restore, stub } from 'sinon';
import request from 'supertest';

import { app } from '../../../main/app';
import { CourtApi } from '../../../main/requests/CourtApi';
import { ReferenceDataApi } from '../../../main/requests/ReferenceDataApi';
import { ServiceCentreApi } from '../../../main/requests/ServiceCentreApi';

describe('Add service centre page', () => {
  const regions = [{ country: 'england', id: '22222222-2222-4222-8222-222222222222', name: 'South East' }];
  const serviceAreas = [{ id: '33333333-3333-4333-8333-333333333333', name: 'Money claims' }];

  beforeEach(() => {
    restore();
  });

  async function getCsrfToken(agent: ReturnType<typeof request.agent>): Promise<string> {
    const response = await agent.get('/add-service-centre');
    const token = response.text.match(/name="_csrf" value="([^"]+)"/)?.[1];

    expect(response.status).toBe(200);
    expect(token).toBeDefined();
    return token as string;
  }

  test('renders the add service centre page for admin users', async () => {
    stub(ReferenceDataApi.prototype, 'getRegions').resolves(regions);
    stub(ReferenceDataApi.prototype, 'getServiceAreas').resolves(serviceAreas);

    const response = await request(app).get('/add-service-centre');

    expect(response.status).toBe(200);
    expect(response.text).toContain('Add new service centre');
    expect(response.text).toContain('Service centre will be closed by default.');
    expect(response.text).toContain('Money claims');
  });

  test('renders the add service centre page for super admin users', async () => {
    stub(ReferenceDataApi.prototype, 'getRegions').resolves(regions);
    stub(ReferenceDataApi.prototype, 'getServiceAreas').resolves(serviceAreas);

    const response = await request(app).get('/add-service-centre').set('x-test-role', 'SuperAdmin');

    expect(response.status).toBe(200);
    expect(response.text).toContain('Add new service centre');
  });

  test('redirects unauthenticated users to sign in', async () => {
    const response = await request(app).get('/add-service-centre').set('x-test-unauthenticated', 'true');

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('/sso/login');
  });

  test('re-renders the add service centre page with validation errors', async () => {
    stub(ReferenceDataApi.prototype, 'getRegions').resolves(regions);
    stub(ReferenceDataApi.prototype, 'getServiceAreas').resolves(serviceAreas);
    const createServiceCentreStub = stub(ServiceCentreApi.prototype, 'createServiceCentre');
    const agent = request.agent(app);
    const csrfToken = await getCsrfToken(agent);

    const response = await agent.post('/add-service-centre').send({ _csrf: csrfToken, name: 'Te', regionId: '' });

    expect(response.status).toBe(200);
    expect(response.text).toContain('There is a problem');
    expect(response.text).toContain('Service centre name must be between 5 and 200 characters');
    expect(response.text).toContain('Select whether this service centre is national, regional or local');
    expect(response.text).toContain('Select a region for the service centre');
    expect(response.text).not.toContain('name="confirmed"');
    expect(createServiceCentreStub.notCalled).toBe(true);
  });

  test('renders the loading page when a service centre is created', async () => {
    const serviceCentre = {
      createdAt: '2026-06-10T10:00:00Z',
      id: '11111111-1111-4111-8111-111111111111',
      lastUpdatedAt: '2026-06-10T10:00:00Z',
      name: 'National Business Centre',
      open: false,
      regionId: regions[0].id,
      catchmentType: 'REGIONAL',
      serviceAreaIds: [serviceAreas[0].id],
      slug: 'national-business-centre',
      warningNotice: null,
    };
    stub(ReferenceDataApi.prototype, 'getRegions').resolves(regions);
    stub(ReferenceDataApi.prototype, 'getServiceAreas').resolves(serviceAreas);
    stub(CourtApi.prototype, 'getCourtByName').resolves(404);
    stub(ServiceCentreApi.prototype, 'getServiceCentreByName').resolves(404);
    const createServiceCentreStub = stub(ServiceCentreApi.prototype, 'createServiceCentre').resolves(serviceCentre);
    const agent = request.agent(app);
    const csrfToken = await getCsrfToken(agent);

    const response = await agent.post('/add-service-centre').send({
      _csrf: csrfToken,
      name: serviceCentre.name,
      regionId: serviceCentre.regionId,
      catchmentType: 'REGIONAL',
      serviceAreaIds: serviceAreas[0].id,
    });

    expect(response.status).toBe(200);
    expect(
      createServiceCentreStub.calledWith({
        name: serviceCentre.name,
        open: false,
        regionId: serviceCentre.regionId,
        catchmentType: 'REGIONAL',
        serviceAreaIds: [serviceAreas[0].id],
      })
    ).toBe(true);
    expect(response.text).toContain('New service centre has been created');
    expect(response.text).toContain(`/service-centres/${serviceCentre.id}/edit/address`);
    expect(response.text).toContain('hods-loading-spinner');
  });

  test('confirms an empty selection, replays the form with CSRF, and creates a closed service centre', async () => {
    const serviceCentre = {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'National Business Centre',
      open: false,
      regionId: regions[0].id,
      serviceAreaIds: [],
      slug: 'national-business-centre',
      warningNotice: null,
    };
    stub(ReferenceDataApi.prototype, 'getRegions').resolves(regions);
    stub(ReferenceDataApi.prototype, 'getServiceAreas').resolves(serviceAreas);
    stub(CourtApi.prototype, 'getCourtByName').resolves(404);
    stub(ServiceCentreApi.prototype, 'getServiceCentreByName').resolves(404);
    const create = stub(ServiceCentreApi.prototype, 'createServiceCentre').resolves(serviceCentre);
    const agent = request.agent(app);
    const csrfToken = await getCsrfToken(agent);
    const form = {
      _csrf: csrfToken,
      name: serviceCentre.name,
      regionId: serviceCentre.regionId,
      catchmentType: 'LOCAL',
    };

    const confirmation = await agent.post('/add-service-centre').send(form);

    expect(confirmation.status).toBe(200);
    expect(confirmation.text).toContain('You are removing all Service Areas from this location.');
    expect(confirmation.text).toContain('name="confirmed" value="true"');
    expect(confirmation.text).toContain(`name="name" value="${form.name}"`);
    expect(confirmation.text).toContain(`name="regionId" value="${form.regionId}"`);
    expect(confirmation.text).toContain('name="catchmentType" value="LOCAL"');
    expect(confirmation.text).toContain('href="/add-service-centre">Cancel</a>');
    expect(create.notCalled).toBe(true);

    const replay = Object.fromEntries(
      [...confirmation.text.matchAll(/<input type="hidden" name="([^"]+)" value="([^"]*)">/g)].map(
        ([, name, value]) => [name, value]
      )
    );
    const response = await agent.post('/add-service-centre').send(replay);

    expect(response.status).toBe(200);
    expect(response.text).toContain('New service centre has been created');
    expect(create.calledOnce).toBe(true);
    expect(create.firstCall.args[0]).toEqual({
      name: serviceCentre.name,
      open: false,
      regionId: serviceCentre.regionId,
      catchmentType: 'LOCAL',
      serviceAreaIds: [],
    });
  });

  test('duplicate name and confirmed invalid fields still show errors without creating', async () => {
    stub(ReferenceDataApi.prototype, 'getRegions').resolves(regions);
    stub(ReferenceDataApi.prototype, 'getServiceAreas').resolves(serviceAreas);
    stub(CourtApi.prototype, 'getCourtByName').resolves(404);
    stub(ServiceCentreApi.prototype, 'getServiceCentreByName').resolves({
      id: '11111111-1111-4111-8111-111111111111',
      name: 'National Business Centre',
    } as never);
    const create = stub(ServiceCentreApi.prototype, 'createServiceCentre');
    const agent = request.agent(app);
    const csrfToken = await getCsrfToken(agent);

    const duplicate = await agent.post('/add-service-centre').send({
      _csrf: csrfToken,
      name: 'National Business Centre',
      regionId: regions[0].id,
      catchmentType: 'NATIONAL',
    });
    expect(duplicate.text).toContain('A service centre with the entered name already exists');
    expect(duplicate.text).not.toContain('name="confirmed"');

    const invalid = await agent.post('/add-service-centre').send({
      _csrf: csrfToken,
      name: 'Te',
      regionId: '',
      confirmed: 'true',
    });
    expect(invalid.text).toContain('There is a problem');
    expect(invalid.text).not.toContain('name="confirmed"');
    expect(create.notCalled).toBe(true);
  });

  test('rejects a post without a csrf token', async () => {
    const createServiceCentreStub = stub(ServiceCentreApi.prototype, 'createServiceCentre');

    const response = await request(app).post('/add-service-centre').set('x-test-csrf-missing', 'true').send({
      name: 'National Business Centre',
      regionId: regions[0].id,
      serviceAreaIds: serviceAreas[0].id,
    });

    expect(response.status).toBe(403);
    expect(response.text).toContain('Something went wrong');
    expect(createServiceCentreStub.notCalled).toBe(true);
  });

  test('renders the service centre address page after create flow', async () => {
    stub(ServiceCentreApi.prototype, 'getServiceCentreById').resolves({
      id: '11111111-1111-4111-8111-111111111111',
      name: 'National Business Centre',
      open: false,
      slug: 'national-business-centre',
      warningNotice: null,
    } as never);
    stub(ServiceCentreApi.prototype, 'getServiceCentreAddressDetails').resolves([]);

    const response = await request(app).get(
      '/service-centres/11111111-1111-4111-8111-111111111111/edit/address?isNewSC=true'
    );

    expect(response.status).toBe(200);
    expect(response.text).toContain('You can have 0-1 addresses per service centre');
  });
});
