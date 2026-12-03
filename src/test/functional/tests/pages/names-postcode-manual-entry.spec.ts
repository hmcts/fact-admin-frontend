import { Locator } from '@playwright/test';

import { expect, test } from '../../fixtures';
import { withCreatedCourt, withCreatedServiceCentre } from '../../helpers/testSupport';
import {
  CourtAddressEditPage,
  CourtAddressListPage,
  CourtAddressSelectPage,
  ServiceCentreAddressEditPage,
  ServiceCentreAddressListPage,
  ServiceCentreAddressSelectPage,
} from '../../page-objects/pages';

import { setAddressCount } from './court-address-test-support';
import { reduceServiceCentreAddressesCount } from './service-centre-address-test-support';

const POSTCODE = 'EH2 4HH';
const MANUAL_MESSAGE = 'This postcode is recognised, but no addresses are available. Enter the address manually.';

// This live regression postcode is recognised by Names but has no Places DPA/LPI addresses.
// Use the real lookup so the test detects changes to the API metadata contract as well as the UI.
test.describe('Names postcode manual entry', { tag: '@functional' }, () => {
  test('creates and edits a court address using a recognised postcode without address records', async ({
    playwright,
    courtAddressSelectPage,
    courtAddressEditPage,
    courtAddressListPage,
    courtAddressEditSuccessPage,
  }) => {
    await withCreatedCourt(playwright, 'Names Postcode Court', {}, async ({ createdCourt }) => {
      await setAddressCount(courtAddressSelectPage.page, createdCourt.id, 1);
      await checkManualEntryAndSave(
        createdCourt.id,
        courtAddressSelectPage,
        courtAddressEditPage,
        courtAddressListPage,
        courtAddressEditSuccessPage.successPanelTitle
      );
    });
  });

  test('creates and edits a service-centre address using a recognised postcode without address records', async ({
    playwright,
    serviceCentreAddressSelectPage,
    serviceCentreAddressEditPage,
    serviceCentreAddressListPage,
    serviceCentreAddressEditSuccessPage,
    serviceCentreAddressDeletePage,
    serviceCentreAddressDeleteSuccessPage,
  }) => {
    await withCreatedServiceCentre(
      playwright,
      'Names Postcode Service Centre',
      { open: true },
      async ({ createdServiceCentre }) => {
        await reduceServiceCentreAddressesCount(
          serviceCentreAddressSelectPage.page,
          serviceCentreAddressListPage,
          serviceCentreAddressDeletePage,
          serviceCentreAddressDeleteSuccessPage,
          createdServiceCentre.id,
          0
        );
        await checkManualEntryAndSave(
          createdServiceCentre.id,
          serviceCentreAddressSelectPage,
          serviceCentreAddressEditPage,
          serviceCentreAddressListPage,
          serviceCentreAddressEditSuccessPage.successPanelTitle
        );
      }
    );
  });
});

async function checkManualEntryAndSave(
  locationId: string,
  selectPage: CourtAddressSelectPage | ServiceCentreAddressSelectPage,
  editPage: CourtAddressEditPage | ServiceCentreAddressEditPage,
  listPage: CourtAddressListPage | ServiceCentreAddressListPage,
  successPanel: Locator
): Promise<void> {
  let addressId: string | undefined;
  for (const addressLine1 of ['126 George Street', 'George House']) {
    await selectPage.goto(locationId, POSTCODE, addressId);
    await expect(selectPage.mainContent.content.getByText(MANUAL_MESSAGE, { exact: true })).toHaveCount(1);
    await expect(selectPage.mainContent.content).not.toContainText('a large user postcode');
    await expect(selectPage.mainContent.content).not.toContainText('a terminated postcode');
    await expect(selectPage.addressSelect).toHaveCount(0);
    await expect(selectPage.continueButton).toHaveCount(0);
    await selectPage.clickEnterAddressManually();
    await expect(editPage.postcodeInput).toHaveValue(POSTCODE);
    // Manual entry omits the hidden identity fields used for a selected OS address.
    await expect(editPage.osAddressDatasetInput).toHaveCount(0);
    await expect(editPage.osAddressUprnInput).toHaveCount(0);
    await editPage.fillAddressForm({ addressLine1, townCity: 'Edinburgh', postcode: POSTCODE });
    await editPage.clickSave();
    await expect(successPanel).toContainText('Address saved');

    await listPage.goto(locationId);
    // The address cell contains every address line, including the postcode.
    const row = listPage.addressesTable.getByRole('row').filter({
      has: listPage.page.getByRole('cell', { name: POSTCODE }),
    });
    await expect(row).toHaveCount(1);
    await expect(row).toContainText(addressLine1);
    const editHref = await listPage.getSpecificAddressEditLink(POSTCODE);
    const savedAddressId = editHref?.match(/\/find\/([0-9a-f-]+)$/i)?.[1];
    expect(savedAddressId).toBeTruthy();
    if (addressId) {
      expect(savedAddressId).toBe(addressId);
    }
    addressId = savedAddressId;
  }
}
