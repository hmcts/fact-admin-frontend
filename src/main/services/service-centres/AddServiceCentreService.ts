import { HttpStatusCode } from 'axios';

import { CourtApi } from '../../requests/CourtApi';
import { ReferenceDataApi } from '../../requests/ReferenceDataApi';
import { ServiceCentreApi } from '../../requests/ServiceCentreApi';
import { Region } from '../../schemas/regionSchema';
import { ServiceArea } from '../../schemas/serviceAreaSchema';
import { ServiceCentre } from '../../schemas/serviceCentreSchema';
import { isHttpStatusCode, toValidationErrorRecord } from '../../utils/apiResponses';
import {
  SERVICE_CENTRE_CATCHMENT_TYPE_MESSAGE,
  SERVICE_CENTRE_REGION_MESSAGE,
} from '../../utils/constants/messageConstants';
import { CATCHMENT_TYPE } from '../../utils/constants/schemaConstants';
import { sortAndSplitIntoColumns } from '../../utils/formHelpers';
import { getServiceCentreNameValidationErrors } from '../../utils/subjectNameValidation';
import { LocationNameService } from '../shared/LocationNameService';

type CatchmentType = NonNullable<ServiceCentre['catchmentType']>;

type AddServiceCentreForm = {
  catchmentType?: string;
  name?: string;
  regionId?: string;
  serviceAreaIds?: string[];
};

type ServiceAreaCheckboxItem = {
  checked: boolean;
  text: string;
  value: string;
};

type AddServiceCentrePageModel = AddServiceCentreForm & {
  errors?: Record<string, string[]>;
  leftColumnServiceAreaItems: ServiceAreaCheckboxItem[];
  pagePath: string;
  pageTitle: string;
  regions: Region[];
  rightColumnServiceAreaItems: ServiceAreaCheckboxItem[];
  serviceAreas: ServiceArea[];
};

type AddServiceCentreSuccessModel = {
  addressRedirectUrl: string;
  pagePath: string;
  pageTitle: string;
  serviceCentreId: string;
  serviceCentreName: string;
};

type AddServiceCentreResult = AddServiceCentrePageModel | AddServiceCentreSuccessModel | HttpStatusCode;

type PreparedServiceCentre = {
  form: { catchmentType?: CatchmentType; name: string; regionId: string; serviceAreaIds: string[] };
  regions: Region[];
  serviceAreas: ServiceArea[];
};

export class AddServiceCentreService {
  public constructor(
    courtApi = new CourtApi(),
    private readonly serviceCentreApi = new ServiceCentreApi(),
    private readonly referenceDataApi = new ReferenceDataApi(),
    private readonly locationNameService = new LocationNameService(courtApi, serviceCentreApi)
  ) {}

  public async getViewModel(form: AddServiceCentreForm = {}): Promise<AddServiceCentrePageModel | HttpStatusCode> {
    const modelData = await this.getModelData();
    if (isHttpStatusCode(modelData)) {
      return modelData;
    }

    return {
      ...form,
      ...this.buildServiceAreaColumns(modelData.serviceAreas, form.serviceAreaIds ?? []),
      pagePath: '/add-service-centre',
      pageTitle: 'Add new service centre',
      ...modelData,
    };
  }

  public validate(form: AddServiceCentreForm): Record<string, string[]> | undefined {
    const errors: Record<string, string[]> = {};
    const name = form.name?.trim();

    const nameErrors = getServiceCentreNameValidationErrors(name);
    if (nameErrors.length > 0) {
      errors.name = nameErrors;
    }

    if (!form.regionId || form.regionId.trim().length === 0) {
      errors.regionId = [SERVICE_CENTRE_REGION_MESSAGE];
    }

    if (!CATCHMENT_TYPE.safeParse(form.catchmentType).success) {
      errors.catchmentType = [SERVICE_CENTRE_CATCHMENT_TYPE_MESSAGE];
    }

    return Object.keys(errors).length > 0 ? errors : undefined;
  }

  public async preflight(form: AddServiceCentreForm): Promise<AddServiceCentrePageModel | HttpStatusCode> {
    const prepared = await this.prepare(form);
    if (isHttpStatusCode(prepared) || !('form' in prepared)) {
      return prepared;
    }

    return this.buildViewModelWithErrors(prepared.form, prepared.regions, prepared.serviceAreas);
  }

  public async create(form: AddServiceCentreForm): Promise<AddServiceCentreResult> {
    const prepared = await this.prepare(form);
    if (isHttpStatusCode(prepared) || !('form' in prepared)) {
      return prepared;
    }

    const createResponse = await this.serviceCentreApi.createServiceCentre({
      ...prepared.form,
      open: false,
    });

    if (isHttpStatusCode(createResponse)) {
      return createResponse;
    }

    if (createResponse instanceof Map) {
      const errors = toValidationErrorRecord(createResponse);
      return this.buildViewModelWithErrors(prepared.form, prepared.regions, prepared.serviceAreas, errors);
    }

    return {
      addressRedirectUrl: `/service-centres/${createResponse.id}/edit/address?isNewSC=true`,
      pagePath: '/add-service-centre/success',
      pageTitle: `New service centre created - ${createResponse.name}`,
      serviceCentreId: createResponse.id,
      serviceCentreName: createResponse.name,
    };
  }

  private async prepare(
    form: AddServiceCentreForm
  ): Promise<PreparedServiceCentre | AddServiceCentrePageModel | HttpStatusCode> {
    const trimmedForm = {
      ...form,
      name: form.name?.trim(),
      serviceAreaIds: form.serviceAreaIds ?? [],
    };
    const validationErrors = this.validate(trimmedForm);
    if (validationErrors) {
      return this.getViewModelWithErrors(trimmedForm, validationErrors);
    }

    const modelData = await this.getModelData();
    if (isHttpStatusCode(modelData)) {
      return modelData;
    }

    const name = trimmedForm.name as string;
    const regionId = trimmedForm.regionId as string;
    const catchmentType = trimmedForm.catchmentType as CatchmentType;
    const duplicateLocationStatus = await this.locationNameService.findDuplicate(name);
    if (duplicateLocationStatus !== HttpStatusCode.NotFound) {
      if (isHttpStatusCode(duplicateLocationStatus)) {
        return duplicateLocationStatus;
      }

      const duplicateLocationType = duplicateLocationStatus.type === 'serviceCentre' ? 'service centre' : 'court';
      return this.buildViewModelWithErrors(trimmedForm, modelData.regions, modelData.serviceAreas, {
        name: [`A ${duplicateLocationType} with the entered name already exists: '${duplicateLocationStatus.name}'`],
      });
    }

    return {
      form: { catchmentType, name, regionId, serviceAreaIds: trimmedForm.serviceAreaIds },
      ...modelData,
    };
  }

  private async getViewModelWithErrors(
    form: AddServiceCentreForm,
    errors: Record<string, string[]>
  ): Promise<AddServiceCentrePageModel | HttpStatusCode> {
    const modelData = await this.getModelData();
    if (isHttpStatusCode(modelData)) {
      return modelData;
    }

    return this.buildViewModelWithErrors(form, modelData.regions, modelData.serviceAreas, errors);
  }

  private async getModelData(): Promise<{ regions: Region[]; serviceAreas: ServiceArea[] } | HttpStatusCode> {
    const regions = await this.referenceDataApi.getRegions();
    if (isHttpStatusCode(regions)) {
      return regions;
    }

    const serviceAreas = await this.referenceDataApi.getServiceAreas();
    if (isHttpStatusCode(serviceAreas)) {
      return serviceAreas;
    }

    return { regions, serviceAreas };
  }

  private buildViewModelWithErrors(
    form: AddServiceCentreForm,
    regions: Region[],
    serviceAreas: ServiceArea[],
    errors?: Record<string, string[]>
  ): AddServiceCentrePageModel {
    return {
      ...form,
      errors,
      ...this.buildServiceAreaColumns(serviceAreas, form.serviceAreaIds ?? []),
      pagePath: '/add-service-centre',
      pageTitle: errors ? 'Error: Add new service centre' : 'Add new service centre',
      regions,
      serviceAreas,
    };
  }

  private buildServiceAreaColumns(
    serviceAreas: ServiceArea[],
    selectedServiceAreaIds: string[]
  ): {
    leftColumnServiceAreaItems: ServiceAreaCheckboxItem[];
    rightColumnServiceAreaItems: ServiceAreaCheckboxItem[];
  } {
    const selectedServiceAreaIdSet = new Set(selectedServiceAreaIds);
    const serviceAreaItems = serviceAreas.map(serviceArea => ({
      checked: selectedServiceAreaIdSet.has(serviceArea.id),
      text: serviceArea.name,
      value: serviceArea.id,
    }));
    const columns = sortAndSplitIntoColumns(serviceAreaItems, item => item.text);

    return {
      leftColumnServiceAreaItems: columns.left,
      rightColumnServiceAreaItems: columns.right,
    };
  }
}
