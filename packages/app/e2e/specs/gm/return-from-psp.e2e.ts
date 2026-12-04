import { redirectResult, route } from '../../data/api';
import { expect, test } from '../../fixtures';
import { chooseSchedule, loader, openPayment, payWithPaypal } from '../../support/app';
import { captureForDocs, DOCS_TAG } from '../../support/docs';

/**
 * While the payment is sent to the PSP, the app shows a loader. When the customer comes back with the browser "back"
 * button, the page is restored from the back/forward cache: its `pageshow` event must hide the loader.
 */
test(
  'the loader is hidden when the page is shown again (back from the PSP)',
  { tag: DOCS_TAG },
  async ({ page, api }) => {
    api.use(route.redirect({ json: redirectResult(), delay: 60_000 }));
    await openPayment(page);
    await chooseSchedule(page, 'Pay in full today');
    await payWithPaypal(page);

    await expect(loader(page)).toBeVisible();

    await captureForDocs(page, {
      screen: 'screen-page-paiement-psp',
      view: 'chargement',
      zones: { loader: loader(page) },
    });
    await page.evaluate(() =>
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })),
    );

    await expect(loader(page)).toBeHidden();
  },
);
