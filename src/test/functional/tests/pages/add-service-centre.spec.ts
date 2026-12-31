import { SERVICE_CENTRE_NAME_LENGTH_ERROR } from '../../../../main/utils/constants/messageConstants';
import { expect, test } from '../../fixtures';
import { createTestCourt } from '../../helpers/courtTestData';
import { withTestLocationPrefix } from '../../helpers/testSupport';

test.describe(
  'Add Service Centre Page Tests',
  {
    tag: '@functional',
  },
  () => {
    test('visibility test', async ({ addServiceCentrePage }) => {
      await addServiceCentrePage.goto();

      await addServiceCentrePage.expectVisibleElements();
      await expect(addServiceCentrePage.heading).toContainText('Add new service centre');
      await expect(addServiceCentrePage.nameInput).toBeVisible();
      await expect(addServiceCentrePage.regionSelect).toBeVisible();
      await expect(addServiceCentrePage.page.locator('input[name="catchmentType"][value="NATIONAL"]')).toBeChecked();
      await expect(addServiceCentrePage.serviceAreaCheckboxes.first()).toBeVisible();
      await expect(addServiceCentrePage.addServiceCentreButton).toBeVisible();
    });

    test('shows validation errors when mandatory fields are missing', async ({ addServiceCentrePage }) => {
      await addServiceCentrePage.goto();
      await addServiceCentrePage.submitInvalidServiceCentre();

      await expect(addServiceCentrePage.errorSummary).toBeVisible();
      await expect(addServiceCentrePage.mainContent.content).toContainText('Enter a name for the service centre');
      await expect(addServiceCentrePage.mainContent.content).toContainText('Select a region for the service centre');
      await expect(addServiceCentrePage.page.locator('input[name="confirmed"]')).toHaveCount(0);
    });

    test('rejects a form submission without a csrf token', async ({ addServiceCentrePage }) => {
      await addServiceCentrePage.goto();
      await expect(addServiceCentrePage.csrfTokenInput).not.toHaveValue('');
      await addServiceCentrePage.csrfTokenInput.evaluate(element => element.remove());

      const responsePromise = addServiceCentrePage.page.waitForResponse(
        response => response.request().method() === 'POST' && new URL(response.url()).pathname === '/add-service-centre'
      );
      await addServiceCentrePage.submitInvalidServiceCentre();
      const response = await responsePromise;

      expect(response.status()).toBe(403);
      await expect(addServiceCentrePage.heading).toContainText('Something went wrong');
    });

    test('shows validation error when service centre name is shorter than five characters', async ({
      addServiceCentrePage,
    }) => {
      await addServiceCentrePage.goto();
      await addServiceCentrePage.nameInput.fill('Te');
      await addServiceCentrePage.regionSelect.selectOption({ index: 1 });
      await addServiceCentrePage.serviceAreaCheckboxes.first().check();
      await addServiceCentrePage.addServiceCentreButton.click();

      await expect(addServiceCentrePage.errorSummary).toBeVisible();
      await expect(addServiceCentrePage.mainContent.content).toContainText(SERVICE_CENTRE_NAME_LENGTH_ERROR);
    });

    test('shows validation error when service centre name contains invalid characters', async ({
      addServiceCentrePage,
    }) => {
      await addServiceCentrePage.goto();
      await addServiceCentrePage.nameInput.fill('Invalid Service Centre #1');
      await addServiceCentrePage.regionSelect.selectOption({ index: 1 });
      await addServiceCentrePage.serviceAreaCheckboxes.first().check();
      await addServiceCentrePage.addServiceCentreButton.click();

      await expect(addServiceCentrePage.errorSummary).toBeVisible();
      await expect(addServiceCentrePage.mainContent.content).toContainText(
        'Service centre name must only include letters, numbers, spaces, apostrophes, commas, full stops, hyphens, ampersands, and brackets'
      );
    });

    test('shows validation error when service centre name already exists', async ({
      addServiceCentrePage,
      playwright,
    }) => {
      await withTestLocationPrefix(
        playwright,
        'Add Service Centre Duplicate Functional Test',
        async ({ courtNamePrefix }) => {
          const serviceCentreName = `${courtNamePrefix} Service Centre`;

          await addServiceCentrePage.goto();
          await addServiceCentrePage.createServiceCentre(serviceCentreName);
          await expect(addServiceCentrePage.loadingStatus).toHaveText(
            'New service centre has been created, loading address page'
          );

          await addServiceCentrePage.goto();
          await addServiceCentrePage.createServiceCentre(serviceCentreName);

          await expect(addServiceCentrePage.errorSummary).toBeVisible();
          await expect(addServiceCentrePage.mainContent.content).toContainText(
            `A service centre with the entered name already exists: '${serviceCentreName}'`
          );
        }
      );
    });

    test('shows validation error when a court already exists with the same name', async ({
      addServiceCentrePage,
      playwright,
    }) => {
      await withTestLocationPrefix(
        playwright,
        'Add Service Centre Court Duplicate Functional Test',
        async ({ apiContext, courtNamePrefix }) => {
          const locationName = `${courtNamePrefix} Location`;
          await createTestCourt(apiContext, {
            courtName: locationName,
            open: true,
          });

          await addServiceCentrePage.goto();
          await addServiceCentrePage.createServiceCentre(locationName);

          await expect(addServiceCentrePage.errorSummary).toBeVisible();
          await expect(addServiceCentrePage.mainContent.content).toContainText(
            `A court with the entered name already exists: '${locationName}'`
          );
        }
      );
    });

    test('confirms creating without service areas, supports Cancel, and preserves the submitted fields', async ({
      addServiceCentrePage,
      serviceCentreGeneralPage,
      homePage,
      playwright,
    }) => {
      await withTestLocationPrefix(
        playwright,
        'Add Service Centre Empty Areas Functional Test',
        async ({ courtNamePrefix }) => {
          const name = `${courtNamePrefix} Service Centre`;
          await addServiceCentrePage.goto();
          await addServiceCentrePage.nameInput.fill(name);
          await addServiceCentrePage.regionSelect.selectOption({ index: 1 });
          await addServiceCentrePage.addServiceCentreButton.click();

          await expect(addServiceCentrePage.mainContent.content).toContainText(
            'You are removing all Service Areas from this location.'
          );
          await addServiceCentrePage.page.getByRole('link', { name: 'Cancel', exact: true }).click();
          await expect(addServiceCentrePage.page).toHaveURL(/\/add-service-centre$/);
          await expect(addServiceCentrePage.nameInput).toHaveValue('');

          await addServiceCentrePage.nameInput.fill(name);
          await addServiceCentrePage.regionSelect.selectOption({ index: 1 });
          await addServiceCentrePage.page.locator('input[name="catchmentType"][value="LOCAL"]').check();
          const region = await addServiceCentrePage.regionSelect.inputValue();
          await addServiceCentrePage.addServiceCentreButton.click();
          await expect(addServiceCentrePage.page.getByRole('button', { name: 'Continue', exact: true })).toBeVisible();
          await addServiceCentrePage.page.getByRole('button', { name: 'Continue', exact: true }).click();

          await expect(addServiceCentrePage.loadingStatus).toHaveText(
            'New service centre has been created, loading address page'
          );
          await addServiceCentrePage.continueToAddress();
          await expect(addServiceCentrePage.page).toHaveURL(/\/service-centres\/[^/]+\/edit\/address\?isNewSC=true$/);
          const serviceCentreId = new URL(addServiceCentrePage.page.url()).pathname.split('/')[2];

          await serviceCentreGeneralPage.goto(serviceCentreId);
          await expect(serviceCentreGeneralPage.nameInput).toHaveValue(name);
          await expect(serviceCentreGeneralPage.closedRadio).toBeChecked();
          await expect(serviceCentreGeneralPage.regionSelect).toHaveValue(region);
          await expect(
            serviceCentreGeneralPage.page.locator('input[name="catchmentType"][value="LOCAL"]')
          ).toBeChecked();
          await expect(serviceCentreGeneralPage.page.locator('input[name="serviceAreaIds"]:checked')).toHaveCount(0);
          await homePage.goto();
          await homePage.searchForCourt(name, true);
          await homePage.expectCourtVisible(name);
          await expect(homePage.table.locator('tr').filter({ hasText: name })).toContainText('Closed');
        }
      );
    });

    test('manual continue link opens the temporary service centre address page', async ({
      addServiceCentrePage,
      playwright,
    }) => {
      await withTestLocationPrefix(
        playwright,
        'Add Service Centre Manual Continue Functional Test',
        async ({ courtNamePrefix }) => {
          const serviceCentreName = `${courtNamePrefix} Service Centre`;

          await addServiceCentrePage.goto();
          await addServiceCentrePage.createServiceCentre(serviceCentreName);

          await expect(addServiceCentrePage.loadingStatus).toHaveText(
            'New service centre has been created, loading address page'
          );
          await addServiceCentrePage.continueToAddress();

          await expect(addServiceCentrePage.heading).toContainText('Address');
          await expect(addServiceCentrePage.mainContent.content).toContainText(
            'If you do not add an address, this service centre will be marked as closed.'
          );
          await expect(addServiceCentrePage.page).toHaveURL(/\/service-centres\/[^/]+\/edit\/address\?isNewSC=true$/);
        }
      );
    });

    test('creates a service centre as closed when no address is added', async ({
      addServiceCentrePage,
      homePage,
      playwright,
    }) => {
      await withTestLocationPrefix(
        playwright,
        'Add Service Centre Closed Functional Test',
        async ({ courtNamePrefix }) => {
          const serviceCentreName = `${courtNamePrefix} Service Centre`;

          await addServiceCentrePage.goto();
          await addServiceCentrePage.createServiceCentre(serviceCentreName);

          await expect(addServiceCentrePage.loadingStatus).toHaveText(
            'New service centre has been created, loading address page'
          );
          await addServiceCentrePage.continueToAddress();
          await expect(addServiceCentrePage.heading).toContainText('Address');

          await homePage.goto();
          await homePage.searchForCourt(serviceCentreName, true);
          await homePage.expectCourtVisible(serviceCentreName);
          await expect(homePage.table.locator('tr').filter({ hasText: serviceCentreName })).toContainText('Closed');
        }
      );
    });

    test('creates a service centre and automatically redirects to the temporary address page', async ({
      addServiceCentrePage,
      homePage,
      playwright,
    }) => {
      await withTestLocationPrefix(playwright, 'Add Service Centre Functional Test', async ({ courtNamePrefix }) => {
        const serviceCentreName = `${courtNamePrefix} Service Centre`;

        await addServiceCentrePage.goto();
        await addServiceCentrePage.createServiceCentre(serviceCentreName);

        await expect(addServiceCentrePage.loadingStatus).toHaveText(
          'New service centre has been created, loading address page'
        );
        const redirectStart = Date.now();
        await expect(addServiceCentrePage.page).toHaveURL(/\/service-centres\/[^/]+\/edit\/address\?isNewSC=true$/, {
          timeout: 9000,
        });
        expect(Date.now() - redirectStart).toBeGreaterThanOrEqual(6900);

        await expect(addServiceCentrePage.heading).toContainText('Address');
        await expect(addServiceCentrePage.mainContent.content).toContainText(
          'If you do not add an address, this service centre will be marked as closed.'
        );

        await homePage.goto();
        await homePage.searchForCourt(serviceCentreName, true);
        await homePage.expectCourtVisible(serviceCentreName);
      });
    });
  }
);
