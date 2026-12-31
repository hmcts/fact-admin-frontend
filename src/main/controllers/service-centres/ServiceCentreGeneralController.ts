import { GET, POST, route } from 'awilix-express';
import { HttpStatusCode } from 'axios';
import { Request, Response } from 'express';

import { SubjectType } from '../../schemas/subjectTypeSchema';
import { ServiceCentreGeneralService } from '../../services/service-centres/ServiceCentreGeneralService';
import BaseController from '../BaseController';
import { buildSectionBreadcrumbs } from '../helpers/breadcrumbs';

@route('/service-centres/:serviceCentreId/edit/general')
export default class ServiceCentreGeneralController extends BaseController {
  constructor(private readonly serviceCentreGeneralService = new ServiceCentreGeneralService()) {
    super();
  }

  @GET()
  public async get(req: Request, res: Response): Promise<void> {
    const serviceCentreId = this.getUuidRouteParam(req, 'serviceCentreId');
    if (!serviceCentreId) {
      this.renderServiceCentreNotFound(res);
      return;
    }

    const viewModel = await this.serviceCentreGeneralService.retrieve(serviceCentreId);
    if (this.renderStatusResponse(res, viewModel, 'service-centre-not-found')) {
      return;
    }

    res.render('service-centre-general-edit', {
      breadcrumbs: this.buildSectionBreadcrumbs(serviceCentreId, viewModel.name!, 'General'),
      model: viewModel,
      pageTitle: viewModel.pageTitle,
    });
  }

  @route('/success')
  @POST()
  public async save(req: Request, res: Response): Promise<void> {
    const serviceCentreId = this.getUuidRouteParam(req, 'serviceCentreId');
    if (!serviceCentreId) {
      this.renderServiceCentreNotFound(res);
      return;
    }

    const form = {
      id: serviceCentreId,
      name: req.body?.name,
      open: this.parseOpen(req.body?.open),
      serviceAreaIds: this.parseSelectedServiceAreaIds(req.body?.serviceAreaIds),
      regionId: req.body?.regionId,
      catchmentType: req.body?.catchmentType,
    };
    const saveResult =
      form.serviceAreaIds.length === 0 && req.body?.confirmed !== 'true'
        ? await this.serviceCentreGeneralService.preflight(form)
        : await this.serviceCentreGeneralService.save(form);

    if (saveResult.type === 'validation-error') {
      res.status(HttpStatusCode.BadRequest);
      res.render('service-centre-general-edit', {
        breadcrumbs: this.buildSectionBreadcrumbs(serviceCentreId, saveResult.viewModel.name!, 'General'),
        model: saveResult.viewModel,
        pageTitle: saveResult.viewModel.pageTitle,
      });
      return;
    }

    if (saveResult.type === 'status') {
      this.renderStatus(res, saveResult.status, 'service-centre-not-found');
      return;
    }

    if (saveResult.type === 'ready') {
      res.render('service-centre-empty-selection-confirm', {
        breadcrumbs: this.buildSectionBreadcrumbs(
          serviceCentreId,
          saveResult.viewModel.name!,
          'General',
          'Confirm service areas'
        ),
        cancelHref: `/service-centres/${serviceCentreId}/edit/general`,
        form,
        formAction: `/service-centres/${serviceCentreId}/edit/general/success`,
        heading: 'Are you sure you want to save the changes to General?',
        pageTitle: `Confirm service areas - ${saveResult.viewModel.name}`,
        selectionType: 'Service Areas',
        serviceCentreName: saveResult.viewModel.name,
      });
      return;
    }

    res.render('common-edit-success', {
      breadcrumbs: this.buildSectionBreadcrumbs(
        serviceCentreId,
        saveResult.viewModel.name!,
        'General',
        'General saved'
      ),
      continueUpdatingHref: `/service-centres/${serviceCentreId}/edit`,
      continueUpdatingText: `Continue updating ${saveResult.viewModel.name}`,
      subjectId: serviceCentreId,
      subjectName: saveResult.viewModel.name,
      subjectType: SubjectType.SERVICE_CENTRE,
      pageTitle: `General saved - ${saveResult.viewModel.name}`,
      successPanelBody: `General details for ${saveResult.viewModel.name} have been saved successfully.`,
      successPanelTitle: 'General details saved',
    });
  }

  private parseOpen(open: unknown): boolean | undefined {
    if (open === 'true' || open === true) {
      return true;
    }
    if (open === 'false' || open === false) {
      return false;
    }
    return undefined;
  }

  private parseSelectedServiceAreaIds(value: unknown): string[] {
    if (Array.isArray(value)) {
      return value.filter((selectedValue): selectedValue is string => typeof selectedValue === 'string');
    }

    if (typeof value === 'string' && value.length > 0) {
      return [value];
    }

    return [];
  }

  private buildSectionBreadcrumbs(
    serviceCentreId: string,
    serviceCentreName: string,
    section: string,
    currentPage?: string
  ) {
    return buildSectionBreadcrumbs(
      serviceCentreId,
      serviceCentreName,
      section,
      section.toLowerCase().replaceAll(' ', '-'),
      currentPage,
      SubjectType.SERVICE_CENTRE
    );
  }
}
