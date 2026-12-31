import type { Response } from 'express';
import { assert, match, mock, stub } from 'sinon';

import AddServiceCentreController from '../../../../main/controllers/service-centres/AddServiceCentreController';
import { AddServiceCentreService } from '../../../../main/services/service-centres/AddServiceCentreService';
import { mockRequest } from '../../mocks/mockRequest';

describe('AddServiceCentreController', () => {
  let addServiceCentreService = new AddServiceCentreService();
  let controller = new AddServiceCentreController(addServiceCentreService);

  beforeEach(() => {
    addServiceCentreService = new AddServiceCentreService();
    controller = new AddServiceCentreController(addServiceCentreService);
  });

  test.each([undefined, 'false', 'TRUE', true])(
    'shows confirmation rather than creating with confirmed=%s',
    async confirmed => {
      const request = mockRequest({});
      request.body = { name: 'National Business Centre', regionId: 'region', catchmentType: 'LOCAL', confirmed };
      const render = stub();
      const response = { render } as unknown as Response;
      const preflight = stub(addServiceCentreService, 'preflight').resolves({
        name: request.body.name,
        regionId: 'region',
        serviceAreaIds: [],
        pagePath: '/add-service-centre',
        pageTitle: 'Add new service centre',
        regions: [],
        serviceAreas: [],
        leftColumnServiceAreaItems: [],
        rightColumnServiceAreaItems: [],
      });
      const create = stub(addServiceCentreService, 'create');

      try {
        await controller.createServiceCentre(request, response);
        assert.calledWith(preflight, {
          name: request.body.name,
          regionId: 'region',
          catchmentType: 'LOCAL',
          serviceAreaIds: [],
        });
        assert.notCalled(create);
        assert.calledWith(
          render,
          'service-centre-empty-selection-confirm',
          match({
            form: { name: request.body.name, regionId: 'region', catchmentType: 'LOCAL', serviceAreaIds: [] },
            cancelHref: '/add-service-centre',
            formAction: '/add-service-centre',
          })
        );
      } finally {
        preflight.restore();
        create.restore();
      }
    }
  );

  test('renders the add service centre view', async () => {
    const response = {
      render: () => '',
    } as unknown as Response;
    const responseMock = mock(response);
    const viewModel = {
      pagePath: '/add-service-centre',
      pageTitle: 'Add new service centre',
      regions: [{ country: 'england', id: '22222222-2222-4222-8222-222222222222', name: 'South East' }],
      serviceAreas: [{ id: '33333333-3333-4333-8333-333333333333', name: 'Money claims' }],
    };
    const getViewModelStub = stub(addServiceCentreService, 'getViewModel').resolves(viewModel);

    responseMock
      .expects('render')
      .once()
      .withArgs('add-service-centre', {
        ...viewModel,
        catchmentType: 'NATIONAL',
        breadcrumbs: [
          { href: '/', text: 'Home' },
          { href: '#', text: 'Add new service centre' },
        ],
      });

    try {
      await controller.get(mockRequest({}), response);

      assert.calledOnce(getViewModelStub);
      responseMock.verify();
    } finally {
      getViewModelStub.restore();
    }
  });

  test('renders the error page when the add service centre view model returns a status code', async () => {
    const response = {
      render: () => '',
      status: () => response,
    } as unknown as Response;
    const responseMock = mock(response);
    const getViewModelStub = stub(addServiceCentreService, 'getViewModel').resolves(500);

    responseMock.expects('status').once().withArgs(500).returns(response);
    responseMock.expects('render').once().withArgs('error');

    try {
      await controller.get(mockRequest({}), response);

      assert.calledOnce(getViewModelStub);
      responseMock.verify();
    } finally {
      getViewModelStub.restore();
    }
  });

  test('re-renders the add service centre page when create returns validation errors', async () => {
    const response = {
      render: () => '',
    } as unknown as Response;
    const request = mockRequest({});
    request.body = { name: 'Te', regionId: '', catchmentType: undefined, serviceAreaIds: [], confirmed: 'true' };
    const responseMock = mock(response);
    const viewModel = {
      errors: {
        name: ['Service centre name should be between 5 and 200 characters'],
      },
      name: 'Te',
      pagePath: '/add-service-centre',
      pageTitle: 'Error: Add new service centre',
      regionId: '',
      regions: [],
      serviceAreaIds: [],
      serviceAreas: [],
    };
    const createStub = stub(addServiceCentreService, 'create').resolves(viewModel);

    responseMock
      .expects('render')
      .once()
      .withArgs('add-service-centre', {
        ...viewModel,
        breadcrumbs: [
          { href: '/', text: 'Home' },
          { href: '#', text: 'Add new service centre' },
        ],
      });

    try {
      await controller.createServiceCentre(request, response);

      assert.calledOnce(createStub);
      assert.calledWith(createStub, { name: 'Te', regionId: '', catchmentType: undefined, serviceAreaIds: [] });
      responseMock.verify();
    } finally {
      createStub.restore();
    }
  });

  test('renders the error page when create returns a status code', async () => {
    const response = {
      render: () => '',
      status: () => response,
    } as unknown as Response;
    const request = mockRequest({});
    request.body = {
      name: 'National Business Centre',
      regionId: '22222222-2222-4222-8222-222222222222',
      catchmentType: 'NATIONAL',
      serviceAreaIds: ['33333333-3333-4333-8333-333333333333', 123],
    };
    const responseMock = mock(response);
    const createStub = stub(addServiceCentreService, 'create').resolves(500);

    responseMock.expects('status').once().withArgs(500).returns(response);
    responseMock.expects('render').once().withArgs('error');

    try {
      await controller.createServiceCentre(request, response);

      assert.calledOnce(createStub);
      assert.calledWith(createStub, {
        name: 'National Business Centre',
        regionId: '22222222-2222-4222-8222-222222222222',
        catchmentType: 'NATIONAL',
        serviceAreaIds: ['33333333-3333-4333-8333-333333333333', '123'],
      });
      responseMock.verify();
    } finally {
      createStub.restore();
    }
  });

  test('renders the add service centre success page when create succeeds', async () => {
    const response = {
      render: () => '',
    } as unknown as Response;
    const request = mockRequest({});
    request.body = {
      name: 'National Business Centre',
      regionId: '22222222-2222-4222-8222-222222222222',
      catchmentType: 'NATIONAL',
      serviceAreaIds: '33333333-3333-4333-8333-333333333333',
    };
    const responseMock = mock(response);
    const viewModel = {
      addressRedirectUrl: '/service-centres/11111111-1111-4111-8111-111111111111/edit/address',
      pagePath: '/add-service-centre/success',
      pageTitle: 'New service centre created - National Business Centre',
      serviceCentreId: '11111111-1111-4111-8111-111111111111',
      serviceCentreName: 'National Business Centre',
    };
    const createStub = stub(addServiceCentreService, 'create').resolves(viewModel);

    responseMock
      .expects('render')
      .once()
      .withArgs('add-service-centre-success', {
        ...viewModel,
        breadcrumbs: [
          { href: '/', text: 'Home' },
          {
            href: '/service-centres/11111111-1111-4111-8111-111111111111/edit',
            text: 'National Business Centre',
          },
          { href: '#', text: 'Addresses' },
        ],
      });

    try {
      await controller.createServiceCentre(request, response);

      assert.calledOnce(createStub);
      assert.calledWith(createStub, {
        name: 'National Business Centre',
        regionId: '22222222-2222-4222-8222-222222222222',
        catchmentType: 'NATIONAL',
        serviceAreaIds: ['33333333-3333-4333-8333-333333333333'],
      });
      responseMock.verify();
    } finally {
      createStub.restore();
    }
  });

  test('passes undefined form values and an empty service area list when body is missing', async () => {
    const response = {
      render: () => '',
    } as unknown as Response;
    const request = mockRequest({});
    request.body = undefined;
    const responseMock = mock(response);
    const viewModel = {
      errors: {
        name: ['Enter a name for the service centre'],
      },
      pagePath: '/add-service-centre',
      pageTitle: 'Error: Add new service centre',
      regions: [],
      serviceAreas: [],
    };
    const createStub = stub(addServiceCentreService, 'preflight').resolves(viewModel);

    responseMock
      .expects('render')
      .once()
      .withArgs('add-service-centre', {
        ...viewModel,
        breadcrumbs: [
          { href: '/', text: 'Home' },
          { href: '#', text: 'Add new service centre' },
        ],
      });

    try {
      await controller.createServiceCentre(request, response);

      assert.calledOnce(createStub);
      assert.calledWith(createStub, {
        name: undefined,
        regionId: undefined,
        catchmentType: undefined,
        serviceAreaIds: [],
      });
      responseMock.verify();
    } finally {
      createStub.restore();
    }
  });
});
