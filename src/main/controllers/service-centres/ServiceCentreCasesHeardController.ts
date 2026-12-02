import { GET, POST, route } from 'awilix-express';
import { HttpStatusCode } from 'axios';
import { Request, Response } from 'express';

import { SubjectType } from '../../schemas/subjectTypeSchema';
import { ServiceCentreCasesHeardService } from '../../services/service-centres/ServiceCentreCasesHeardService';
import BaseController from '../BaseController';
import { buildSectionBreadcrumbs } from '../helpers/breadcrumbs';

@route('/service-centres/:serviceCentreId/edit/cases-heard')
export default class ServiceCentreCasesHeardController extends BaseController {
  constructor(private readonly serviceCentreCasesHeardService = new ServiceCentreCasesHeardService()) {
    super();
  }

  @GET()
  public async get(req: Request, res: Response): Promise<void> {
    const serviceCentreId = this.getUuidRouteParam(req, 'serviceCentreId');
    if (!serviceCentreId) {
      this.renderServiceCentreNotFound(res);
      return;
    }

    const viewModel = await this.serviceCentreCasesHeardService.getCasesHeardPage(serviceCentreId);

    if (this.renderStatusResponse(res, viewModel, 'service-centre-not-found')) {
      return;
    }

    res.render('service-centre-cases-heard', {
      ...viewModel,
      breadcrumbs: this.buildCasesHeardBreadcrumbs(serviceCentreId, viewModel.serviceCentreName),
    });
  }

  @route('/success')
  @POST()
  public async postSuccess(req: Request, res: Response): Promise<void> {
    const serviceCentreId = this.getUuidRouteParam(req, 'serviceCentreId');
    if (!serviceCentreId) {
      this.renderServiceCentreNotFound(res);
      return;
    }

    const selectedAreasOfLaw = this.serviceCentreCasesHeardService.getSelectedAreasOfLaw(req.body?.areasOfLaw);
    if (selectedAreasOfLaw.length === 0 && req.body?.confirmed !== 'true') {
      const viewModel = await this.serviceCentreCasesHeardService.getCasesHeardPage(
        serviceCentreId,
        selectedAreasOfLaw
      );
      if (this.renderStatusResponse(res, viewModel, 'service-centre-not-found')) {
        return;
      }

      res.render('service-centre-empty-selection-confirm', {
        breadcrumbs: this.buildCasesHeardBreadcrumbs(
          serviceCentreId,
          viewModel.serviceCentreName,
          'Confirm cases heard'
        ),
        cancelHref: `/service-centres/${serviceCentreId}/edit/cases-heard`,
        form: { areasOfLaw: selectedAreasOfLaw },
        formAction: `/service-centres/${serviceCentreId}/edit/cases-heard/success`,
        heading: 'Are you sure you want to save the changes to Cases Heard?',
        pageTitle: `Confirm cases heard - ${viewModel.serviceCentreName}`,
        selectionType: 'Cases Heard',
        serviceCentreName: viewModel.serviceCentreName,
      });
      return;
    }

    const saveResult = await this.serviceCentreCasesHeardService.saveCasesHeard(serviceCentreId, selectedAreasOfLaw);

    if (saveResult.type === 'validation_error') {
      res.status(HttpStatusCode.BadRequest);
      res.render('service-centre-cases-heard', {
        ...saveResult.viewModel,
        breadcrumbs: this.buildCasesHeardBreadcrumbs(serviceCentreId, saveResult.viewModel.serviceCentreName),
      });
      return;
    }

    if (saveResult.type === 'status') {
      this.renderStatus(res, saveResult.status, 'service-centre-not-found');
      return;
    }

    res.render('common-edit-success', {
      breadcrumbs: this.buildCasesHeardBreadcrumbs(
        serviceCentreId,
        saveResult.viewModel.serviceCentreName,
        'Cases heard saved'
      ),
      continueUpdatingHref: `/service-centres/${serviceCentreId}/edit`,
      continueUpdatingText: `Continue updating ${saveResult.viewModel.serviceCentreName}`,
      subjectId: serviceCentreId,
      subjectName: saveResult.viewModel.serviceCentreName,
      subjectType: SubjectType.SERVICE_CENTRE,
      pageTitle: `Cases heard saved - ${saveResult.viewModel.serviceCentreName}`,
      successPanelBody: `Cases heard for ${saveResult.viewModel.serviceCentreName} have been saved successfully.`,
      successPanelTitle: 'Cases heard saved',
    });
  }

  private buildCasesHeardBreadcrumbs(serviceCentreId: string, serviceCentreName: string, currentPage?: string) {
    return buildSectionBreadcrumbs(
      serviceCentreId,
      serviceCentreName,
      'Cases heard',
      'cases-heard',
      currentPage,
      SubjectType.SERVICE_CENTRE
    );
  }
}
