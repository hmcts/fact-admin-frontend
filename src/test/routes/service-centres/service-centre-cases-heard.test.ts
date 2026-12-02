import { HttpStatusCode } from 'axios';
import { restore, stub } from 'sinon';
import request from 'supertest';

import { app } from '../../../main/app';
import { ServiceCentreApi } from '../../../main/requests/ServiceCentreApi';

describe('Service centre cases heard page', () => {
  const serviceCentreId = '11111111-1111-4111-8111-111111111111';

  beforeEach(() => {
    restore();
  });

  test('renders the cases heard page for a valid known service centre', async () => {
    stub(ServiceCentreApi.prototype, 'getServiceCentreById').resolves({
      id: serviceCentreId,
      name: 'Reading Service Centre',
      open: true,
      slug: 'reading-service-centre',
      warningNotice: null,
    } as never);
    stub(ServiceCentreApi.prototype, 'getServiceCentreAreasOfLaw').resolves([
      {
        areaOfLawType: {
          id: '22222222-2222-4222-8222-222222222222',
          name: 'Divorce',
          nameCy: 'Ysgariad',
        },
        selected: true,
      },
      {
        areaOfLawType: {
          id: '33333333-3333-4333-8333-333333333333',
          name: 'Probate',
          nameCy: 'Profiant',
        },
        selected: false,
      },
    ] as never);

    const response = await request(app).get(`/service-centres/${serviceCentreId}/edit/cases-heard`);

    expect(response.status).toBe(HttpStatusCode.Ok);
    expect(response.text).toContain('Cases heard');
    expect(response.text).toContain('Select the types of cases heard at this service centre.');
    expect(response.text).toContain('Divorce');
    expect(response.text).toContain('Probate');
  });

  test('renders not found for an invalid UUID', async () => {
    const getServiceCentreByIdStub = stub(ServiceCentreApi.prototype, 'getServiceCentreById');

    const response = await request(app).get('/service-centres/not-a-uuid/edit/cases-heard');

    expect(response.status).toBe(HttpStatusCode.NotFound);
    expect(response.text).toContain('Service centre not found');
    expect(getServiceCentreByIdStub.notCalled).toBe(true);
  });

  test('updates selected areas of law and renders success page', async () => {
    stub(ServiceCentreApi.prototype, 'getServiceCentreById').resolves({
      id: serviceCentreId,
      name: 'Reading Service Centre',
      open: true,
      slug: 'reading-service-centre',
      warningNotice: null,
    } as never);
    const updateStub = stub(ServiceCentreApi.prototype, 'updateServiceCentreAreasOfLaw').resolves(HttpStatusCode.Ok);

    const response = await request(app)
      .post(`/service-centres/${serviceCentreId}/edit/cases-heard/success`)
      .type('form')
      .send('areasOfLaw=22222222-2222-4222-8222-222222222222&areasOfLaw=33333333-3333-4333-8333-333333333333');

    expect(response.status).toBe(HttpStatusCode.Ok);
    expect(response.text).toContain('Cases heard saved');
    expect(response.text).toContain('Cases heard for Reading Service Centre have been saved successfully.');
    expect(updateStub.calledOnce).toBe(true);
    expect(updateStub.firstCall.args[0]).toEqual({
      areasOfLaw: ['22222222-2222-4222-8222-222222222222', '33333333-3333-4333-8333-333333333333'],
      serviceCentreId,
    });
  });

  test('confirms no cases heard and saves an empty array only after Continue', async () => {
    stub(ServiceCentreApi.prototype, 'getServiceCentreById').resolves({
      id: serviceCentreId,
      name: 'Reading Service Centre',
      open: true,
      slug: 'reading-service-centre',
      warningNotice: null,
    } as never);
    stub(ServiceCentreApi.prototype, 'getServiceCentreAreasOfLaw').resolves([
      {
        areaOfLawType: {
          id: '22222222-2222-4222-8222-222222222222',
          name: 'Divorce',
          nameCy: 'Ysgariad',
        },
        selected: true,
      },
    ] as never);
    const updateStub = stub(ServiceCentreApi.prototype, 'updateServiceCentreAreasOfLaw').resolves(HttpStatusCode.Ok);

    const response = await request(app)
      .post(`/service-centres/${serviceCentreId}/edit/cases-heard/success`)
      .type('form')
      .send('');

    expect(response.status).toBe(HttpStatusCode.Ok);
    expect(response.text).toContain('You are removing all Cases Heard from this location.');
    expect(response.text).toContain('name="confirmed" value="true"');
    expect(response.text).toContain(`action="/service-centres/${serviceCentreId}/edit/cases-heard/success"`);
    expect(response.text).toContain(`href="/service-centres/${serviceCentreId}/edit/cases-heard">Cancel</a>`);
    expect(updateStub.notCalled).toBe(true);

    const confirmed = await request(app)
      .post(`/service-centres/${serviceCentreId}/edit/cases-heard/success`)
      .send({ confirmed: 'true' });
    expect(confirmed.status).toBe(HttpStatusCode.Ok);
    expect(confirmed.text).toContain('Cases heard saved');
    expect(updateStub.calledOnce).toBe(true);
    expect(updateStub.firstCall.args[0]).toEqual({ areasOfLaw: [], serviceCentreId });
  });

  test.each([HttpStatusCode.NotFound, HttpStatusCode.BadGateway])('preserves preflight errors (%s)', async status => {
    stub(ServiceCentreApi.prototype, 'getServiceCentreById').resolves(status);
    const update = stub(ServiceCentreApi.prototype, 'updateServiceCentreAreasOfLaw');
    const response = await request(app).post(`/service-centres/${serviceCentreId}/edit/cases-heard/success`).send({});

    expect(response.status).toBe(status);
    expect(response.text).not.toContain('name="confirmed"');
    expect(update.notCalled).toBe(true);
  });
});
