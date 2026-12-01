import { expect, test } from '../../fixtures';
import { withCreatedServiceCentre } from '../../helpers/testSupport';

test.describe(
  'Service Centre Edit Cases Heard - Smoke',
  {
    tag: '@smoke',
  },
  () => {
    test('smoke test', async ({ playwright, serviceCentreCasesHeardPage }) => {
      await withCreatedServiceCentre(
        playwright,
        'Service Centre Edit Cases Heard Smoke Test',
        { open: true },
        async ({ createdServiceCentre }) => {
          await serviceCentreCasesHeardPage.goto(createdServiceCentre.id);
          await expect(serviceCentreCasesHeardPage.heading).toContainText('Cases heard');
          const breadcrumb = serviceCentreCasesHeardPage.page.getByLabel('Breadcrumb');
          await expect(breadcrumb.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
          await expect(breadcrumb.getByRole('link', { name: createdServiceCentre.name })).toHaveAttribute(
            'href',
            `/service-centres/${createdServiceCentre.id}/edit`
          );
          await expect(breadcrumb).toContainText('Cases heard');
        }
      );
    });
  }
);

test.describe(
  'Service Centre Edit Cases Heard',
  {
    tag: '@functional',
  },
  () => {
    test('saves cases heard and persists selected values on re-open', async ({
      playwright,
      serviceCentreCasesHeardPage,
    }) => {
      await withCreatedServiceCentre(
        playwright,
        'Service Centre Edit Cases Heard Functional Test',
        { open: true },
        async ({ createdServiceCentre }) => {
          await serviceCentreCasesHeardPage.goto(createdServiceCentre.id);
          await serviceCentreCasesHeardPage.selectFirstCaseType();
          await serviceCentreCasesHeardPage.save();

          await expect(serviceCentreCasesHeardPage.successPanel).toContainText('Cases heard saved');
          await expect(serviceCentreCasesHeardPage.successPanel).toContainText(
            `Cases heard for ${createdServiceCentre.name} have been saved successfully.`
          );

          await serviceCentreCasesHeardPage.goto(createdServiceCentre.id);
          await expect(
            serviceCentreCasesHeardPage.page.locator('input[name="areasOfLaw"]:checked').first()
          ).toBeChecked();
        }
      );
    });

    test('confirms clearing cases heard, supports Cancel, and persists an empty selection after Continue', async ({
      playwright,
      serviceCentreCasesHeardPage,
    }) => {
      await withCreatedServiceCentre(
        playwright,
        'Service Centre Edit Cases Heard Confirmation Functional Test',
        { open: true },
        async ({ createdServiceCentre }) => {
          await serviceCentreCasesHeardPage.goto(createdServiceCentre.id);
          await serviceCentreCasesHeardPage.clearSelectedCaseTypes();
          await serviceCentreCasesHeardPage.selectFirstCaseType();
          await serviceCentreCasesHeardPage.save();
          await expect(serviceCentreCasesHeardPage.successPanel).toContainText('Cases heard saved');

          await serviceCentreCasesHeardPage.goto(createdServiceCentre.id);
          await serviceCentreCasesHeardPage.clearSelectedCaseTypes();
          await serviceCentreCasesHeardPage.save();

          await expect(serviceCentreCasesHeardPage.mainContent.content).toContainText(
            'You are removing all Cases Heard from this location.'
          );
          await serviceCentreCasesHeardPage.page.getByRole('link', { name: 'Cancel', exact: true }).click();
          await expect(serviceCentreCasesHeardPage.page).toHaveURL(
            new RegExp(`/service-centres/${createdServiceCentre.id}/edit/cases-heard$`)
          );
          await expect(serviceCentreCasesHeardPage.page.locator('input[name="areasOfLaw"]:checked')).toHaveCount(1);

          await serviceCentreCasesHeardPage.clearSelectedCaseTypes();
          await serviceCentreCasesHeardPage.save();
          await serviceCentreCasesHeardPage.page.getByRole('button', { name: 'Continue', exact: true }).click();
          await expect(serviceCentreCasesHeardPage.successPanel).toContainText('Cases heard saved');
          await serviceCentreCasesHeardPage.goto(createdServiceCentre.id);
          await expect(serviceCentreCasesHeardPage.page.locator('input[name="areasOfLaw"]:checked')).toHaveCount(0);
        }
      );
    });
  }
);
