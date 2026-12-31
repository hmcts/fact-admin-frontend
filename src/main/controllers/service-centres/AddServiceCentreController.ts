import { GET, POST, route } from 'awilix-express';
import { Request, Response } from 'express';

import { AddServiceCentreService } from '../../services/service-centres/AddServiceCentreService';
import BaseController from '../BaseController';
import { buildPageBreadcrumbs } from '../helpers/breadcrumbs';

@route('/add-service-centre')
export default class AddServiceCentreController extends BaseController {
  constructor(private readonly addServiceCentreService = new AddServiceCentreService()) {
    super();
  }

  @GET()
  public async get(_req: Request, res: Response): Promise<void> {
    const viewModel = await this.addServiceCentreService.getViewModel();

    if (typeof viewModel === 'number') {
      this.renderError(res, viewModel);
      return;
    }

    res.render('add-service-centre', {
      ...viewModel,
      catchmentType: 'NATIONAL',
      breadcrumbs: buildPageBreadcrumbs('Add new service centre'),
    });
  }

  @POST()
  public async createServiceCentre(req: Request, res: Response): Promise<void> {
    const form = {
      name: req.body?.name ?? undefined,
      regionId: req.body?.regionId ?? undefined,
      catchmentType: req.body?.catchmentType ?? undefined,
      serviceAreaIds: this.getSelectedServiceAreaIds(req.body?.serviceAreaIds),
    };
    const requiresConfirmation = form.serviceAreaIds.length === 0 && req.body?.confirmed !== 'true';
    const createResult = requiresConfirmation
      ? await this.addServiceCentreService.preflight(form)
      : await this.addServiceCentreService.create(form);

    if (typeof createResult === 'number') {
      this.renderError(res, createResult);
      return;
    }

    if (!('serviceCentreId' in createResult)) {
      if (requiresConfirmation && !createResult.errors) {
        res.render('service-centre-empty-selection-confirm', {
          breadcrumbs: [
            { href: '/', text: 'Home' },
            { href: '/add-service-centre', text: 'Add new service centre' },
            { href: '#', text: 'Confirm service areas' },
          ],
          cancelHref: '/add-service-centre',
          form,
          formAction: '/add-service-centre',
          heading: 'Are you sure you want to add this service centre without Service Areas?',
          pageTitle: 'Confirm service areas - Add new service centre',
          selectionType: 'Service Areas',
          serviceCentreName: createResult.name,
        });
        return;
      }

      res.render('add-service-centre', {
        ...createResult,
        breadcrumbs: buildPageBreadcrumbs('Add new service centre'),
      });
      return;
    }

    res.render('add-service-centre-success', {
      ...createResult,
      breadcrumbs: [
        { href: '/', text: 'Home' },
        {
          href: `/service-centres/${createResult.serviceCentreId}/edit`,
          text: createResult.serviceCentreName,
        },
        { href: '#', text: 'Addresses' },
      ],
    });
  }

  private getSelectedServiceAreaIds(serviceAreaIds: unknown): string[] {
    if (Array.isArray(serviceAreaIds)) {
      return serviceAreaIds.map(String);
    }

    if (typeof serviceAreaIds === 'string' && serviceAreaIds.length > 0) {
      return [serviceAreaIds];
    }

    return [];
  }
}
