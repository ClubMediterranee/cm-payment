---
id: screen-confirmation-paiement
type: screen
domain: statuts-erreurs
title: 'Confirmation du paiement CAPS'
summary: "La page de l'application web CAPS qui affiche le résultat d'un paiement : validé ou échoué, avec le dossier et le montant formaté dans la langue et la devise du paiement."
lang: fr
description: |
  La page `/<émetteur>/confirmation?payment_status=…&booking_id=…&payment_amount=…&payment_currency=…&locale=…`,
  ouverte au retour du paiement. Son titre nomme l'émetteur (« Payment confirmation - GM ») ; elle rappelle le dossier
  et le montant, puis le résultat. Un GM la voit sans se connecter ; GO et PARTNERS se connectent en vendeur (OIDC GO).
  Les vues sont dessinées à partir des captures des tests E2E (données de test, libellés par défaut en anglais).
tags: [caps, paiement, e2e]
related:
  - 'kb://caps/screen-page-paiement'
  - 'kb://caps/paiement-page-caps-client'
written-from: 'cm-payment c86c2d4 (@clubmed/app 1.0.0, suite Playwright packages/app/e2e)'
checks: 0
metadata:
  application: 'Application web CAPS (packages/app)'
  technology: 'React'
  route: '/:issuer/confirmation'
  tests: 'packages/app/e2e/specs/navigation.e2e.ts › Confirmation'
  captures: 'pnpm --filter @clubmed/app test:e2e:docs'
views:
  - id: validee
    title: 'Paiement validé'
    description: '`payment_status=OK` : « Your payment has been validated », avec le dossier 1234567 et 2 000,00 €.'
    metadata: { test: 'navigation.e2e.ts › Confirmation › a validated payment' }
    zones:
      - id: title
        label: 'Payment confirmation - GM'
        kind: block
        description: "Titre de la page, suivi du code de l'émetteur (GM, GO, PARTNERS)."
      - id: booking
        label: 'My booking'
        kind: block
        description: 'Numéro du dossier payé (`booking_id`).'
      - id: amount
        label: 'Amount'
        kind: block
        description: 'Montant payé, formaté dans la langue et la devise du paiement (2 000,00 € en fr-FR, US$1,234.50 en en-GB et USD).'
        rules: [RG-002]
      - id: status
        label: 'Your payment has been validated'
        kind: message
        description: 'Résultat du paiement.'
        rules: [RG-001]
  - id: echouee
    title: 'Paiement échoué'
    description: 'Tout statut autre que `OK` (KO, REFUSED_PSP…) : « Your payment has failed ».'
    metadata: { test: 'navigation.e2e.ts › Confirmation › a failed payment' }
    zones:
      - id: status
        label: 'Your payment has failed'
        kind: message
        description: 'Résultat du paiement.'
        rules: [RG-001]
  - id: validee-vendeur
    title: 'Paiement validé (vendeur)'
    description: 'La même confirmation pour un vendeur GO, après sa connexion sur OIDC GO : « Payment confirmation - GO ».'
    metadata:
      { test: 'navigation.e2e.ts › Confirmation › a seller confirmation requires the seller login' }
    zones:
      - id: title
        label: 'Payment confirmation - GO'
        kind: block
        description: "Titre de la page, suivi du code de l'émetteur du vendeur (GO, PARTNERS)."
        rules: [RG-003]
transitions:
  - { from: validee, on: 'retour du PSP', to: validee, when: 'payment_status=OK' }
  - { from: echouee, on: 'retour du PSP', to: echouee, when: 'tout autre statut' }
rules:
  - id: RG-001
    text: "Seul `payment_status=OK` est un paiement validé ; tout autre statut s'affiche comme un échec."
    source: 'e2e/specs/navigation.e2e.ts › Confirmation › any status other than OK is shown as failed'
    zones: [status]
  - id: RG-002
    text: 'Le montant est formaté dans la langue (`locale`) et la devise (`payment_currency`) du paiement.'
    source: 'e2e/specs/navigation.e2e.ts › Confirmation › formats the amount in the currency and locale of the payment'
    zones: [amount]
  - id: RG-003
    text: 'Un GM voit la confirmation sans se connecter ; un vendeur GO ou PARTNERS doit se connecter sur OIDC GO.'
    source: 'e2e/specs/navigation.e2e.ts › Confirmation'
  - id: RG-004
    text: 'Les libellés viennent du CMS (« Confirmation de paiement - GM », « Votre paiement a été validé » en français) quand il les fournit.'
    source: 'e2e/specs/navigation.e2e.ts › Confirmation › uses the CMS wording'
caveats:
  - text: 'Les captures viennent des tests E2E : données de test et libellés par défaut en anglais.'
    kind: e2e
  - text: "Les 5 statuts renvoyés par CAPS sur callback_url sont décrits dans le domaine Statuts et erreurs ; cette page n'en distingue que deux (validé, échoué)."
    kind: e2e
---
