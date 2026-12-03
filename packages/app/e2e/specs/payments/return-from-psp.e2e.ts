import { redirectResult, route } from '../../data/api';
import { expect, test } from '../../fixtures';
import { chooseSchedule, openPayment, payWithPaypal } from '../../support/app';

/**
 * While the payment is sent to the PSP, the app shows a loader. When the customer comes back with the browser "back"
 * button, the page is restored from the back/forward cache: its `pageshow` event must hide the loader.
 */
test('the loader is hidden when the page is shown again (back from the PSP)', async ({
  page,
  api,
}) => {
  api.use(route.redirect({ json: redirectResult(), delay: 60_000 }));
  const loader = page.locator('svg[viewBox="0 0 140 140"]');
  await openPayment(page);
  await chooseSchedule(page, 'Pay in full today');
  await payWithPaypal(page);

  await expect(loader).toBeVisible();

  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })),
  );

  await expect(loader).toBeHidden();
});
