import { HttpStatusCode } from 'axios';
import { restore, stub } from 'sinon';
import request from 'supertest';

import { app } from '../../../main/app';
import { CourtApi } from '../../../main/requests/CourtApi';
import { ReferenceDataApi } from '../../../main/requests/ReferenceDataApi';
import { ServiceCentreApi } from '../../../main/requests/ServiceCentreApi';

describe('Service centre general page', () => {
  const serviceCentreId = '11111111-1111-4111-8111-111111111111';
  const serviceAreas = [
    { id: '22222222-2222-4222-8222-222222222222', name: 'Adoption' },
    { id: '33333333-3333-4333-8333-333333333333', name: 'Children' },
  ];
  const regions = [{ country: 'england', id: '44444444-4444-4444-8444-444444444444', name: 'South East' }];

  beforeEach(() => {
    restore();
  });

  test('renders the general edit page for a valid known service centre', async () => {
    stub(ServiceCentreApi.prototype, 'getServiceCentreById').resolves({
      id: serviceCentreId,
      name: 'Reading Service Centre',
      open: true,
      regionId: regions[0].id,
      serviceAreaIds: [serviceAreas[0].id],
      slug: 'reading-service-centre',
      warningNotice: null,
    } as never);
    stub(ReferenceDataApi.prototype, 'getServiceAreas').resolves(serviceAreas as never);
    stub(ReferenceDataApi.prototype, 'getRegions').resolves(regions);

    const response = await request(app).get(`/service-centres/${serviceCentreId}/edit/general`);

    expect(response.status).toBe(HttpStatusCode.Ok);
    expect(response.text).toContain('General - Reading Service Centre');
    expect(response.text).toContain('Service centre name');
    expect(response.text).toContain('Enter the name of the service centre. Only capitalise the first letter.');
    expect(response.text).toContain(
      'Please specify the service areas of the service centre. This affects citizen search results.'
    );
    expect(response.text).toContain(serviceAreas[0].name);
    expect(response.text).toContain(serviceAreas[1].name);
    expect(response.text).toContain(
      `<form method="post" action="/service-centres/${serviceCentreId}/edit/general/success">`
    );
  });

  test('renders not found for an invalid UUID on GET', async () => {
    const getServiceCentreByIdStub = stub(ServiceCentreApi.prototype, 'getServiceCentreById');

    const response = await request(app).get('/service-centres/not-a-uuid/edit/general');

    expect(response.status).toBe(HttpStatusCode.NotFound);
    expect(response.text).toContain('Service centre not found');
    expect(getServiceCentreByIdStub.notCalled).toBe(true);
  });

  test('updates service centre details and renders success page', async () => {
    stub(ServiceCentreApi.prototype, 'getServiceCentreById').resolves({
      id: serviceCentreId,
      name: 'Reading Service Centre',
      open: true,
      regionId: regions[0].id,
      serviceAreaIds: [serviceAreas[0].id],
      slug: 'reading-service-centre',
      warningNotice: null,
    } as never);
    stub(ReferenceDataApi.prototype, 'getServiceAreas').resolves(serviceAreas as never);
    stub(ReferenceDataApi.prototype, 'getRegions').resolves(regions);
    stub(CourtApi.prototype, 'getCourtByName').resolves(HttpStatusCode.NotFound);
    stub(ServiceCentreApi.prototype, 'getServiceCentreByName').resolves(HttpStatusCode.NotFound);
    const updateServiceCentreStub = stub(ServiceCentreApi.prototype, 'updateServiceCentre').resolves({
      id: serviceCentreId,
      name: 'Updated Service Centre',
      open: false,
      regionId: regions[0].id,
      catchmentType: 'REGIONAL',
      serviceAreaIds: [serviceAreas[1].id],
      slug: 'updated-service-centre',
      warningNotice: null,
    } as never);

    const response = await request(app)
      .post(`/service-centres/${serviceCentreId}/edit/general/success`)
      .type('form')
      .send(
        `name=Updated%20Service%20Centre&open=false&serviceAreaIds=${serviceAreas[1].id}&regionId=${regions[0].id}&catchmentType=REGIONAL`
      );

    expect(response.status).toBe(HttpStatusCode.Ok);
    expect(response.text).toContain('General details saved');
    expect(response.text).toContain('General details for Updated Service Centre have been saved successfully.');
    expect(response.text).toContain('Continue updating Updated Service Centre');
    expect(updateServiceCentreStub.calledOnce).toBe(true);
    expect(updateServiceCentreStub.firstCall.args[0]).toMatchObject({
      id: serviceCentreId,
      name: 'Updated Service Centre',
      open: false,
      regionId: regions[0].id,
      serviceAreaIds: [serviceAreas[1].id],
    });
  });

  test('shows an error when no catchment type is selected', async () => {
    stub(ServiceCentreApi.prototype, 'getServiceCentreById').resolves({
      id: serviceCentreId,
      name: 'Reading Service Centre',
      open: true,
      regionId: regions[0].id,
      serviceAreaIds: [serviceAreas[0].id],
      slug: 'reading-service-centre',
      warningNotice: null,
    } as never);
    stub(ReferenceDataApi.prototype, 'getServiceAreas').resolves(serviceAreas as never);
    stub(ReferenceDataApi.prototype, 'getRegions').resolves(regions);
    stub(CourtApi.prototype, 'getCourtByName').resolves(HttpStatusCode.NotFound);
    stub(ServiceCentreApi.prototype, 'getServiceCentreByName').resolves(HttpStatusCode.NotFound);
    const updateServiceCentreStub = stub(ServiceCentreApi.prototype, 'updateServiceCentre').resolves({
      id: serviceCentreId,
      name: 'Updated Service Centre',
      open: false,
      regionId: regions[0].id,
      catchmentType: 'REGIONAL',
      serviceAreaIds: [serviceAreas[1].id],
      slug: 'updated-service-centre',
      warningNotice: null,
    } as never);

    const response = await request(app)
      .post(`/service-centres/${serviceCentreId}/edit/general/success`)
      .type('form')
      .send(
        `name=Updated%20Service%20Centre&open=false&serviceAreaIds=${serviceAreas[1].id}&regionId=${regions[0].id}`
      );

    expect(response.status).toBe(HttpStatusCode.BadRequest);
    expect(response.text).toContain('Select whether this service centre is national, regional or local');
    expect(updateServiceCentreStub.notCalled).toBe(true);
  });

  test('selects the saved catchment type', async () => {
    stub(ServiceCentreApi.prototype, 'getServiceCentreById').resolves({
      id: serviceCentreId,
      name: 'Reading Service Centre',
      open: true,
      regionId: regions[0].id,
      catchmentType: 'REGIONAL',
      serviceAreaIds: [serviceAreas[0].id],
      slug: 'reading-service-centre',
      warningNotice: null,
    } as never);
    stub(ReferenceDataApi.prototype, 'getServiceAreas').resolves(serviceAreas as never);
    stub(ReferenceDataApi.prototype, 'getRegions').resolves(regions);

    const response = await request(app).get(`/service-centres/${serviceCentreId}/edit/general`);

    expect(response.status).toBe(HttpStatusCode.Ok);
    expect(response.text).toMatch(/name="catchmentType"[^>]*value="REGIONAL"[^>]*checked>/);
    expect(response.text).not.toMatch(/name="catchmentType"[^>]*value="NATIONAL"[^>]*checked>/);
  });

  test('confirms an empty selection before updating and preserves the submitted general fields', async () => {
    stub(ServiceCentreApi.prototype, 'getServiceCentreById').resolves({
      id: serviceCentreId,
      name: 'Reading Service Centre',
      open: true,
      regionId: regions[0].id,
      serviceAreaIds: [serviceAreas[0].id],
      slug: 'reading-service-centre',
      warningNotice: null,
    } as never);
    stub(ReferenceDataApi.prototype, 'getServiceAreas').resolves(serviceAreas as never);
    stub(ReferenceDataApi.prototype, 'getRegions').resolves(regions);
    stub(CourtApi.prototype, 'getCourtByName').resolves(HttpStatusCode.NotFound);
    stub(ServiceCentreApi.prototype, 'getServiceCentreByName').resolves(HttpStatusCode.NotFound);
    const updateServiceCentreStub = stub(ServiceCentreApi.prototype, 'updateServiceCentre').resolves({
      id: serviceCentreId,
      name: 'Updated & Service Centre',
      open: false,
      regionId: regions[0].id,
      serviceAreaIds: [],
      slug: 'reading-service-centre',
      warningNotice: null,
    });

    const response = await request(app)
      .post(`/service-centres/${serviceCentreId}/edit/general/success`)
      .type('form')
      .send(`name=Updated%20%26%20Service%20Centre&open=false&regionId=${regions[0].id}&catchmentType=LOCAL`);

    expect(response.status).toBe(HttpStatusCode.Ok);
    expect(response.text).toContain('You are removing all Service Areas from this location.');
    expect(response.text).toContain('name="name" value="Updated &amp; Service Centre"');
    expect(response.text).toContain('name="open" value="false"');
    expect(response.text).toContain(`name="regionId" value="${regions[0].id}"`);
    expect(response.text).toContain('name="catchmentType" value="LOCAL"');
    expect(response.text).toContain(`href="/service-centres/${serviceCentreId}/edit/general">Cancel</a>`);
    expect(updateServiceCentreStub.notCalled).toBe(true);

    const confirmed = await request(app).post(`/service-centres/${serviceCentreId}/edit/general/success`).send({
      name: 'Updated & Service Centre',
      open: 'false',
      regionId: regions[0].id,
      catchmentType: 'LOCAL',
      confirmed: 'true',
    });
    expect(confirmed.status).toBe(HttpStatusCode.Ok);
    expect(confirmed.text).toContain('General details saved');
    expect(updateServiceCentreStub.calledOnce).toBe(true);
    expect(updateServiceCentreStub.firstCall.args[0]).toMatchObject({
      name: 'Updated & Service Centre',
      open: false,
      regionId: regions[0].id,
      catchmentType: 'LOCAL',
      serviceAreaIds: [],
    });
  });

  test.each([undefined, 'true'])(
    'validates other fields before warning or saving with confirmed=%s',
    async confirmed => {
      stub(ServiceCentreApi.prototype, 'getServiceCentreById').resolves({
        id: serviceCentreId,
        name: 'Reading Service Centre',
        open: true,
        regionId: regions[0].id,
        serviceAreaIds: [serviceAreas[0].id],
      } as never);
      stub(ReferenceDataApi.prototype, 'getServiceAreas').resolves(serviceAreas);
      stub(ReferenceDataApi.prototype, 'getRegions').resolves(regions);
      const update = stub(ServiceCentreApi.prototype, 'updateServiceCentre');

      const response = await request(app)
        .post(`/service-centres/${serviceCentreId}/edit/general/success`)
        .send({ name: '', regionId: '', confirmed });

      expect(response.status).toBe(HttpStatusCode.BadRequest);
      expect(response.text).toContain('Enter a name for the service centre');
      expect(response.text).toContain('Select whether the service centre is open or closed');
      expect(response.text).toContain('Please specify the region for this service centre');
      expect(response.text).not.toContain('name="confirmed"');
      expect(update.notCalled).toBe(true);
    }
  );

  test('rejects an update without a csrf token', async () => {
    const updateServiceCentreStub = stub(ServiceCentreApi.prototype, 'updateServiceCentre');

    const response = await request(app)
      .post(`/service-centres/${serviceCentreId}/edit/general/success`)
      .set('x-test-csrf-missing', 'true')
      .type('form')
      .send(
        `name=Updated%20Service%20Centre&open=false&serviceAreaIds=${serviceAreas[1].id}&regionId=${regions[0].id}`
      );

    expect(response.status).toBe(HttpStatusCode.Forbidden);
    expect(response.text).toContain('Something went wrong');
    expect(updateServiceCentreStub.notCalled).toBe(true);
  });
});
