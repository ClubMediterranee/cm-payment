/** French CMS wording of the app (`caps_content.app`, served by `/rest/payment_content`). It must be complete: the app
 * validates the whole `app` object and falls back to its default (English) wording when a key is missing. */
export const frenchAppContent = {
  payment: {
    title: 'Paiement',
    stayUnavailable: 'Nous ne parvenons pas à récupérer votre séjour.',
    retryLater: 'Veuillez réessayer plus tard.',
  },
  header: { back: 'Retour', stayAt: 'Votre séjour :' },
  stay: {
    placeholder: 'Votre séjour',
    dates: 'Du {start} au {end}',
    adults: 'Pour {adults} adultes',
    adultsAndChildren: 'Pour {adults} adultes et {children} enfants',
    reference: 'Référence {id}',
  },
  confirmation: {
    title: 'Confirmation de paiement - {issuer}',
    myBooking: 'Ma réservation',
    amount: 'Montant',
    paymentValidated: 'Votre paiement a été validé',
    paymentFailed: 'Votre paiement a échoué',
  },
  notFound: 'Page introuvable',
};
