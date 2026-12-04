---
id: screen-page-paiement-ancien-theme
type: screen
domain: integration-sdk
title: 'Page de paiement CAPS : ancien thème'
summary: "La page de paiement CAPS dans l'ancien thème (legacy), utilisé quand la configuration ne précise pas de thème : client GM et vendeur."
lang: fr
description: |
  La page de paiement dans l'ancien thème du SDK CAPS (`legacy`), choisi par la configuration CAPS
  (`/rest/payment_config`) ou utilisé par défaut quand elle n'en donne pas. Mêmes données et mêmes règles que le thème
  actuel (kb://caps/screen-page-paiement, kb://caps/screen-page-paiement-vendeur), avec une autre mise en page :
  échéanciers et moyens en listes, l'échéancier complet et le premier moyen choisis d'office. Vues dessinées à partir des
  captures des tests E2E, avec des données de test.
tags: [caps, paiement, e2e]
related:
  - 'kb://caps/paiement-page-caps-client'
  - 'kb://caps/paiement-page-caps-vendeur'
  - 'kb://caps/screen-page-paiement'
  - 'kb://caps/screen-page-paiement-vendeur'
written-from: 'cm-payment 0e2109c (@clubmed/app 1.0.0, suite Playwright packages/app/e2e)'
checks: 0
metadata:
  application: 'Application web CAPS (packages/app)'
  technology: 'React, SDK @clubmed/caps'
  route: '/:issuer/:type/:id'
  tests: 'packages/app/e2e/specs'
  captures: 'pnpm --filter @clubmed/app test:e2e:docs'
views:
  - id: formulaire
    title: 'Formulaire de paiement (GM, ancien thème)'
    description: "Le client GM : « Choose your payment schedule » avec la totalité choisie d'office, « Which payment method would you like to use? » avec le premier moyen choisi, « Terms and conditions », puis « Pay »."
    metadata:
      {
        test: 'gm/legacy/full-payment.e2e.ts › Payment (legacy theme) › preselects the full amount and the first provider, then redirects to the PSP',
      }
    zones:
      - id: providers
        label: 'Which payment method would you like to use?'
        kind: block
        description: 'Les moyens du GM, le premier choisi d’office.'
        rules: [RG-002]
      - id: submit
        label: 'Pay'
        kind: button
        description: 'Envoie le paiement puis le client vers le PSP.'
        rules: [RG-002]
  - id: lien-paiement
    title: 'Lien de paiement (vendeur, ancien thème)'
    description: "Un vendeur GO : le moyen VoxPay est choisi d'office, « How would you like to be contacted? » propose « By SMS » et « By Email » avec le mobile et l'e-mail du client préremplis."
    metadata:
      {
        test: 'seller/legacy/contact-choice.e2e.ts › Seller: contact choice (legacy theme) › GO: sends the payment link of the preselected provider by SMS',
      }
    zones:
      - id: contact
        label: 'How would you like to be contacted?'
        kind: field
        input: true
        description: 'Le canal du lien (« By SMS », « By Email ») et le contact du client.'
        rules: [RG-003]
  - id: acompte
    title: 'Acompte (GM, ancien thème)'
    description: "Le client GM choisit « I pay today, at no charge, a deposit of 500,00 € » au lieu de la totalité : seul l'acompte part au PSP."
    metadata: { test: 'gm/legacy/deposit.e2e.ts › Payment (legacy theme) › pays the deposit' }
    zones:
      - id: deposit
        label: 'I pay today, at no charge, a deposit of 500,00 €'
        kind: field
        input: true
        description: "L'acompte proposé par l'échéancier, à la place de la totalité choisie d'office."
        rules: [RG-004]
  - id: montant-libre
    title: 'Montant libre (GM, ancien thème)'
    description: "Avec l'action PAYMENT_PARTIAL, le client saisit le montant à payer (700 € sur un reste de 1 500 €)."
    metadata:
      {
        test: 'gm/legacy/partial-amount.e2e.ts › Payment options (legacy theme) › pays a free amount (PAYMENT_PARTIAL)',
      }
    zones:
      - id: amount
        label: 'amount'
        kind: field
        input: true
        description: 'Le montant saisi, envoyé tel quel (`amount`) avec l’action PAYMENT_PARTIAL.'
        rules: [RG-004]
  - id: proposition
    title: 'Proposition (GM, ancien thème)'
    description: 'Une proposition GM se paie sans connexion, avec la même page que la réservation.'
    metadata:
      { test: 'gm/legacy/proposal.e2e.ts › Payment options (legacy theme) › pays a GM proposal' }
rules:
  - id: RG-001
    text: "L'ancien thème s'affiche quand la configuration CAPS le demande (`theme: legacy`) ou ne donne pas de thème."
    source: 'e2e/specs/gm/legacy/default-theme.e2e.ts'
  - id: RG-002
    text: "Dans l'ancien thème, la totalité et le premier moyen de paiement sont choisis d'office ; le paiement part comme dans le thème actuel."
    source: 'e2e/specs/gm/legacy/full-payment.e2e.ts'
    zones: [providers, submit]
  - id: RG-003
    text: 'Le vendeur choisit le contact du client dans « How would you like to be contacted? » ; le lien part par SMS (modèle 4) ou par e-mail, comme dans le thème actuel.'
    source: 'e2e/specs/seller/legacy/contact-choice.e2e.ts'
    zones: [contact]
  - id: RG-004
    text: "L'acompte et le montant libre (action PAYMENT_PARTIAL) se choisissent comme dans le thème actuel ; seul le montant choisi part au PSP (`amount`)."
    source: 'e2e/specs/gm/legacy/deposit.e2e.ts ; gm/legacy/partial-amount.e2e.ts'
    zones: [deposit, amount]
caveats:
  - text: 'Les captures viennent des tests E2E : données de test, appels simulés, libellés par défaut en anglais (le CMS fournit les libellés réels de chaque langue).'
    kind: e2e
  - text: "Dans l'ancien thème, un moyen ni carte ni virement (Alipay) reprend le libellé de PayPal (« I pay by PayPal the amount of ») : libellé par défaut du SDK, à confirmer avec le libellé du CMS."
    kind: to-confirm
    view: formulaire
  - text: "L'image du village (« France ») n'est pas chargée dans les tests : sans image de test."
    kind: e2e
    view: formulaire
---
