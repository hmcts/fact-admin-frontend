import { env } from '../../../../testUtils/nunjucksHelper';

describe('Add Service Centre View', () => {
  test.each(['Service Areas', 'Cases Heard'])(
    'renders the %s confirmation and editable-field replay',
    selectionType => {
      const html = env.render('service-centre-empty-selection-confirm.njk', {
        csrfToken: 'fresh-token',
        pagePath: '/service-centres/id/edit/general/success',
        pageTitle: 'Confirm changes',
        heading: 'Are you sure?',
        serviceCentreName: 'Reading & District Centre',
        selectionType,
        formAction: '/service-centres/id/edit/general/success',
        cancelHref: '/service-centres/id/edit/general',
        form: {
          name: 'Reading & District Centre',
          open: false,
          regionId: 'region',
          serviceAreaIds: [],
          areasOfLaw: [],
          _csrf: 'old-token',
          confirmed: 'false',
          unwanted: 'must-not-replay',
        },
      });

      expect(html).toContain(`You are removing all ${selectionType} from this location.`);
      expect(html).toContain(
        'When you remove this the location will no longer be found using the ‘I do not have the name’ search for citizens. Do you want to do this?'
      );
      expect(html).toContain('action="/service-centres/id/edit/general/success"');
      expect(html).toContain('name="name" value="Reading & District Centre"');
      expect(html).toContain('name="open" value="false"');
      expect(html).toContain('name="regionId" value="region"');
      expect(html.match(/name="_csrf"/g)).toHaveLength(1);
      expect(html).toContain('name="_csrf" value="fresh-token"');
      expect(html.match(/name="confirmed"/g)).toHaveLength(1);
      expect(html).toContain('name="confirmed" value="true"');
      expect(html).not.toContain('name="serviceAreaIds"');
      expect(html).not.toContain('name="areasOfLaw"');
      expect(html).not.toContain('old-token');
      expect(html).not.toContain('must-not-replay');
      expect(html).toContain('Continue');
      expect(html).toContain('href="/service-centres/id/edit/general">Cancel</a>');
    }
  );

  test('renders the add service centre page', () => {
    const html = env.render('add-service-centre.njk', {
      leftColumnServiceAreaItems: [
        { checked: false, text: 'Money claims', value: '44444444-4444-4444-8444-444444444444' },
      ],
      pagePath: '/add-service-centre',
      pageTitle: 'Add new service centre',
      regions: [
        { id: '22222222-2222-4222-8222-222222222222', name: 'South East' },
        { id: '33333333-3333-4333-8333-333333333333', name: 'North West' },
      ],
      rightColumnServiceAreaItems: [{ checked: false, text: 'Probate', value: '55555555-5555-4555-8555-555555555555' }],
      serviceAreas: [
        { id: '44444444-4444-4444-8444-444444444444', name: 'Money claims' },
        { id: '55555555-5555-4555-8555-555555555555', name: 'Probate' },
      ],
    });

    expect(html).toContain('Add new service centre');
    expect(html).toContain('Service centre will be closed by default.');
    expect(html).toContain('Name');
    expect(html).toContain('Enter the name of the service centre.');
    expect(html).toContain('Region');
    expect(html).toContain('Select the region in which the service centre is located.');
    expect(html).toContain('Service areas');
    expect(html).toContain('Money claims');
    expect(html).toContain('Probate');
    expect(html).toContain('id="serviceAreaIds-left"');
    expect(html).toContain('id="serviceAreaIds-right"');
    expect(html).toContain('cases-heard-checkboxes');
    expect(html).toContain('Add service centre');
    expect(html).toContain('action="/add-service-centre"');
  });

  test('renders validation errors', () => {
    const html = env.render('add-service-centre.njk', {
      errors: {
        name: ['Enter a name for the service centre'],
        regionId: ['Select a region for the service centre'],
        serviceAreaIds: ['Please specify the service areas of the service centre'],
      },
      leftColumnServiceAreaItems: [
        { checked: false, text: 'Money claims', value: '44444444-4444-4444-8444-444444444444' },
      ],
      name: '',
      pagePath: '/add-service-centre',
      pageTitle: 'Error: Add new service centre',
      regionId: '',
      regions: [{ id: '22222222-2222-4222-8222-222222222222', name: 'South East' }],
      rightColumnServiceAreaItems: [],
      serviceAreaIds: [],
      serviceAreas: [{ id: '44444444-4444-4444-8444-444444444444', name: 'Money claims' }],
    });

    expect(html).toContain('There is a problem');
    expect(html).toContain('Enter a name for the service centre');
    expect(html).toContain('href="#name"');
    expect(html).toContain('Select a region for the service centre');
    expect(html).toContain('href="#regionId"');
    expect(html).toContain('Please specify the service areas of the service centre');
    expect(html).toContain('href="#serviceAreaIds"');
  });

  test('renders the add service centre success loading page', () => {
    const serviceCentreId = '11111111-1111-4111-8111-111111111111';
    const html = env.render('add-service-centre-success.njk', {
      addressRedirectUrl: `/service-centres/${serviceCentreId}/edit/address`,
      pagePath: '/add-service-centre/success',
      pageTitle: 'New service centre created - National Business Centre',
      serviceCentreId,
      serviceCentreName: 'National Business Centre',
    });

    expect(html).toContain('New service centre created - National Business Centre');
    expect(html).toContain(
      'New service centre has been created, you will be redirected to the edit address page shortly. If you do not add an address, this service centre will be marked as closed.'
    );
    expect(html).toContain('hods-loading-spinner');
    expect(html).toContain(
      '<span class="govuk-visually-hidden" role="status" aria-live="polite">New service centre has been created, loading address page</span>'
    );
    expect(html).not.toContain('<div class="hods-loading-spinner" role="status"');
    expect(html).toContain(`data-redirect-url="/service-centres/${serviceCentreId}/edit/address"`);
    expect(html).toContain('Continue to add an address for National Business Centre');
  });

  test('renders csrf hidden input in add service centre form', () => {
    const html = env.render('add-service-centre.njk', {
      csrfToken: 'test-csrf-token-123',
      leftColumnServiceAreaItems: [
        { checked: false, text: 'Money claims', value: '44444444-4444-4444-8444-444444444444' },
      ],
      pagePath: '/add-service-centre',
      pageTitle: 'Add new service centre',
      regions: [{ id: '22222222-2222-4222-8222-222222222222', name: 'South East' }],
      rightColumnServiceAreaItems: [{ checked: false, text: 'Probate', value: '55555555-5555-4555-8555-555555555555' }],
      serviceAreas: [
        { id: '44444444-4444-4444-8444-444444444444', name: 'Money claims' },
        { id: '55555555-5555-4555-8555-555555555555', name: 'Probate' },
      ],
    });

    expect(html).toContain('name="_csrf"');
    expect(html).toContain('type="hidden"');
    expect(html).toContain('value="test-csrf-token-123"');
  });
});
