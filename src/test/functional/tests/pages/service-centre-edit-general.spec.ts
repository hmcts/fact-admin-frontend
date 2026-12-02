import { expect, test } from '../../fixtures';
import { withCreatedServiceCentre } from '../../helpers/testSupport';

test.describe(
  'Service Centre Edit General',
  {
    tag: '@smoke',
  },
  () => {
    test('smoke test', async ({ playwright, serviceCentreGeneralPage }) => {
      await withCreatedServiceCentre(
        playwright,
        'Service Centre Edit General Smoke Test',
        { open: true },
        async ({ createdServiceCentre }) => {
          await serviceCentreGeneralPage.goto(createdServiceCentre.id);
          await expect(serviceCentreGeneralPage.heading).toContainText('General');
          const breadcrumb = serviceCentreGeneralPage.page.getByLabel('Breadcrumb');
          await expect(breadcrumb.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
          await expect(breadcrumb.getByRole('link', { name: createdServiceCentre.name })).toHaveAttribute(
            'href',
            `/service-centres/${createdServiceCentre.id}/edit`
          );
          await expect(breadcrumb).toContainText('General');
        }
      );
    });
  }
);

test.describe(
  'Service Centre Edit General',
  {
    tag: '@functional',
  },
  () => {
    test('rejects a form submission without a csrf token', async ({ serviceCentreGeneralPage, playwright }) => {
      await withCreatedServiceCentre(
        playwright,
        'Service Centre Edit General CSRF Test',
        { open: true },
        async ({ createdServiceCentre }) => {
          await serviceCentreGeneralPage.goto(createdServiceCentre.id);
          await expect(serviceCentreGeneralPage.csrfTokenInput).not.toHaveValue('');
          await serviceCentreGeneralPage.csrfTokenInput.evaluate(element => element.remove());

          const responsePromise = serviceCentreGeneralPage.page.waitForResponse(
            response =>
              response.request().method() === 'POST' &&
              new URL(response.url()).pathname === `/service-centres/${createdServiceCentre.id}/edit/general/success`
          );
          await serviceCentreGeneralPage.save();
          const response = await responsePromise;

          expect(response.status()).toBe(403);
          await expect(serviceCentreGeneralPage.heading).toContainText('Something went wrong');
        }
      );
    });

    test('saves general details and persists values on re-open', async ({ serviceCentreGeneralPage, playwright }) => {
      await withCreatedServiceCentre(
        playwright,
        'Service Centre Edit General Functional Test',
        { open: true },
        async ({ createdServiceCentre }) => {
          const updatedName = `${createdServiceCentre.name} Updated`;

          await serviceCentreGeneralPage.goto(createdServiceCentre.id);
          await serviceCentreGeneralPage.updateServiceCentreName(updatedName);
          await serviceCentreGeneralPage.closedRadio.check();
          await serviceCentreGeneralPage.clearSelectedServiceAreas();
          await serviceCentreGeneralPage.selectFirstServiceArea();
          await serviceCentreGeneralPage.save();

          await expect(serviceCentreGeneralPage.successPanel).toContainText('General details saved');
          await expect(serviceCentreGeneralPage.successPanel).toContainText(
            `General details for ${updatedName} have been saved successfully.`
          );
          await expect(
            serviceCentreGeneralPage.page.getByRole('link', { name: `Continue updating ${updatedName}` })
          ).toHaveAttribute('href', `/service-centres/${createdServiceCentre.id}/edit`);

          await serviceCentreGeneralPage.goto(createdServiceCentre.id);
          await expect(serviceCentreGeneralPage.nameInput).toHaveValue(updatedName);
          await expect(serviceCentreGeneralPage.closedRadio).toBeChecked();
          await expect(serviceCentreGeneralPage.page.locator('input[name="serviceAreaIds"]:checked')).toHaveCount(1);
        }
      );
    });

    test('shows validation errors when general fields are missing', async ({
      serviceCentreGeneralPage,
      playwright,
    }) => {
      await withCreatedServiceCentre(
        playwright,
        'Service Centre Edit General Validation Functional Test',
        { open: true },
        async ({ createdServiceCentre }) => {
          await serviceCentreGeneralPage.goto(createdServiceCentre.id);
          await serviceCentreGeneralPage.updateServiceCentreName('');
          await serviceCentreGeneralPage.clearSelectedServiceAreas();
          await serviceCentreGeneralPage.clearOpenStatusSelection();
          await serviceCentreGeneralPage.save();

          await expect(serviceCentreGeneralPage.errorSummary).toBeVisible();
          await expect(serviceCentreGeneralPage.mainContent.content).toContainText(
            'Enter a name for the service centre'
          );
          await expect(serviceCentreGeneralPage.mainContent.content).toContainText(
            'Select whether the service centre is open or closed'
          );
          await expect(serviceCentreGeneralPage.page.locator('input[name="confirmed"]')).toHaveCount(0);
        }
      );
    });

    test('confirms clearing service areas, leaves data unchanged on Cancel, and replays edited general fields', async ({
      serviceCentreGeneralPage,
      playwright,
    }) => {
      await withCreatedServiceCentre(
        playwright,
        'Service Centre Empty Areas Functional Test',
        { open: true },
        async ({ createdServiceCentre }) => {
          await serviceCentreGeneralPage.goto(createdServiceCentre.id);
          await serviceCentreGeneralPage.clearSelectedServiceAreas();
          await serviceCentreGeneralPage.selectFirstServiceArea();
          await serviceCentreGeneralPage.save();
          await expect(serviceCentreGeneralPage.successPanel).toContainText('General details saved');

          const updatedName = `${createdServiceCentre.name} Updated`;
          await serviceCentreGeneralPage.goto(createdServiceCentre.id);
          await serviceCentreGeneralPage.nameInput.fill(updatedName);
          await serviceCentreGeneralPage.closedRadio.check();
          await serviceCentreGeneralPage.clearSelectedServiceAreas();
          await serviceCentreGeneralPage.save();
          await expect(serviceCentreGeneralPage.mainContent.content).toContainText(
            'You are removing all Service Areas from this location.'
          );
          await serviceCentreGeneralPage.page.getByRole('link', { name: 'Cancel', exact: true }).click();
          await expect(serviceCentreGeneralPage.page).toHaveURL(
            new RegExp(`/service-centres/${createdServiceCentre.id}/edit/general$`)
          );
          await expect(serviceCentreGeneralPage.nameInput).toHaveValue(createdServiceCentre.name);
          await expect(serviceCentreGeneralPage.openRadio).toBeChecked();
          await expect(serviceCentreGeneralPage.page.locator('input[name="serviceAreaIds"]:checked')).toHaveCount(1);

          await serviceCentreGeneralPage.nameInput.fill(updatedName);
          await serviceCentreGeneralPage.closedRadio.check();
          await serviceCentreGeneralPage.regionSelect.selectOption({ index: 1 });
          const region = await serviceCentreGeneralPage.regionSelect.inputValue();
          await serviceCentreGeneralPage.clearSelectedServiceAreas();
          await serviceCentreGeneralPage.save();
          await serviceCentreGeneralPage.page.getByRole('button', { name: 'Continue', exact: true }).click();
          await expect(serviceCentreGeneralPage.successPanel).toContainText('General details saved');

          await serviceCentreGeneralPage.goto(createdServiceCentre.id);
          await expect(serviceCentreGeneralPage.nameInput).toHaveValue(updatedName);
          await expect(serviceCentreGeneralPage.closedRadio).toBeChecked();
          await expect(serviceCentreGeneralPage.regionSelect).toHaveValue(region);
          await expect(serviceCentreGeneralPage.page.locator('input[name="serviceAreaIds"]:checked')).toHaveCount(0);
        }
      );
    });

    test('updates region and persists selected value on re-open', async ({ serviceCentreGeneralPage, playwright }) => {
      await withCreatedServiceCentre(
        playwright,
        'Service Centre Edit General Region Functional Test',
        { open: true },
        async ({ createdServiceCentre }) => {
          await serviceCentreGeneralPage.goto(createdServiceCentre.id);

          // Pick a non-placeholder region option so we can verify persistence.
          const regionOptions = serviceCentreGeneralPage.regionSelect.locator('option');
          const optionCount = await regionOptions.count();

          let selectedRegionValue: string | null = null;
          for (let index = 1; index < optionCount; index++) {
            const value = await regionOptions.nth(index).getAttribute('value');
            if (value) {
              selectedRegionValue = value;
              break;
            }
          }

          expect(selectedRegionValue, 'Expected at least one selectable region option').toBeTruthy();

          await serviceCentreGeneralPage.regionSelect.selectOption(selectedRegionValue!);
          await serviceCentreGeneralPage.save();

          await expect(serviceCentreGeneralPage.successPanel).toContainText('General details saved');

          await serviceCentreGeneralPage.goto(createdServiceCentre.id);
          await expect(serviceCentreGeneralPage.regionSelect).toHaveValue(selectedRegionValue!);
        }
      );
    });

    test('shows validation error when region is not specified', async ({ serviceCentreGeneralPage, playwright }) => {
      await withCreatedServiceCentre(
        playwright,
        'Service Centre Edit General Region Validation Functional Test',
        { open: true },
        async ({ createdServiceCentre }) => {
          await serviceCentreGeneralPage.goto(createdServiceCentre.id);

          // Select the placeholder option (first item): "Select a region"
          await serviceCentreGeneralPage.regionSelect.selectOption({ index: 0 });

          await serviceCentreGeneralPage.save();

          await expect(serviceCentreGeneralPage.errorSummary).toBeVisible();
          await expect(serviceCentreGeneralPage.mainContent.content).toContainText(
            'Please specify the region for this service centre'
          );
        }
      );
    });
  }
);
