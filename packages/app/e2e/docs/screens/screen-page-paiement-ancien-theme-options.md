---
id: screen-page-paiement-ancien-theme-options
type: screen
domain: integration-sdk
title: 'Page de paiement CAPS : options du client GM (ancien thème)'
summary: "Les options de la page de paiement CAPS dans l'ancien thème : adresse de facturation préremplie, simulation Oney, don à la Fondation et commentaire."
lang: fr
description: |
  Les options de la page de paiement GM dans l'ancien thème du SDK CAPS (`legacy`) : mêmes données et mêmes règles que
  dans le thème actuel, avec une autre mise en page. Vues dessinées à partir des captures des tests E2E, avec des données
  de test. Le formulaire de base de l'ancien thème est décrit dans l'écran « Page de paiement CAPS : ancien thème ».
tags: [caps, paiement, e2e]
related:
  - 'kb://caps/paiement-page-caps-client'
  - 'kb://caps/paiement-options-client'
  - 'kb://caps/screen-page-paiement-ancien-theme'
  - 'kb://caps/screen-page-paiement-options'
  - 'kb://caps/screen-page-paiement-psp'
written-from: 'cm-payment 76d479b (@clubmed/app 1.0.0, suite Playwright packages/app/e2e)'
checks: 0
metadata:
  application: 'Application web CAPS (packages/app)'
  technology: 'React, SDK @clubmed/caps'
  route: '/:issuer/:type/:id'
  tests: 'packages/app/e2e/specs/gm/legacy'
  captures: 'pnpm --filter @clubmed/app test:e2e:docs'
views:
  - id: adresse-facturation
    title: 'Adresse de facturation préremplie (ancien thème)'
    description: "Pour un moyen qui demande l'adresse de facturation, « Billing address » est prérempli avec le profil du client (Jeanne Martin, 1 rue de la Paix, 75002, FR)."
    metadata:
      {
        test: 'gm/legacy/billing-address.e2e.ts › Payment options (legacy theme) › prefills the billing address from the customer profile',
      }
    zones:
      - id: billing
        label: 'Billing address'
        kind: block
        input: true
        description: "L'adresse de facturation, préremplie, envoyée dans `billing_details`."
        rules: [RG-001]
  - id: oney
    title: 'Simulation Oney (ancien thème)'
    description: "Avec Oney éligible, l'ancien thème simule les échéances Oney sur le montant du paiement (`/rest/payment_providers/EHIPAYBNPL/simulation`, `payment_amount=2000`)."
    metadata:
      {
        test: 'gm/legacy/bnpl-oney.e2e.ts › Payment (legacy theme) › simulates the Oney instalments',
      }
  - id: don-commentaires
    title: 'Don et commentaire (ancien thème)'
    description: "Sur une réservation (PAYMENT_RESA) avec le don et les commentaires activés : « Not this time! » est choisi d'office, le client choisit 20,00 € et écrit un commentaire. Sans les conditions du don cochées, « Please accept the terms and conditions of your donation » bloque le paiement."
    metadata:
      {
        test: 'gm/legacy/donation-comments.e2e.ts › Payment options (legacy theme) › adds a donation and a comment (PAYMENT_RESA)',
      }
    zones:
      - id: donation-error
        label: 'Please accept the terms and conditions of your donation'
        kind: message
        description: 'Affiché tant que « I accept the donation terms and conditions » n’est pas coché ; aucun paiement ne part.'
        rules: [RG-003]
      - id: comments
        label: 'Enter your comments'
        kind: field
        input: true
        description: 'Le commentaire du client, envoyé dans `comments`.'
        rules: [RG-004]
rules:
  - id: RG-001
    text: "Dans l'ancien thème, l'adresse de facturation demandée par le moyen est préremplie avec le profil du client et part dans `billing_details`."
    source: 'e2e/specs/gm/legacy/billing-address.e2e.ts'
    zones: [billing]
  - id: RG-002
    text: "Quand Oney est éligible, l'ancien thème simule ses échéances sur le montant du paiement."
    source: 'e2e/specs/gm/legacy/bnpl-oney.e2e.ts'
  - id: RG-003
    text: "Le don (PAYMENT_RESA, don activé) n'est pas choisi d'office (« Not this time! ») ; choisi, il exige l'acceptation de ses conditions et part dans `donation_amount`."
    source: 'e2e/specs/gm/legacy/donation-comments.e2e.ts'
    zones: [donation-error]
  - id: RG-004
    text: 'Avec les commentaires activés, le commentaire du client part dans `comments`.'
    source: 'e2e/specs/gm/legacy/donation-comments.e2e.ts'
    zones: [comments]
caveats:
  - text: 'Les captures viennent des tests E2E : données de test, appels simulés, libellés par défaut en anglais (le CMS fournit les libellés réels de chaque langue).'
    kind: e2e
  - text: "La simulation Oney est simulée par le test : les montants affichés ne sont pas ceux d'Oney."
    kind: e2e
    view: oney
  - text: "« Simulation Oney » : les échéances s'affichent « 2th due date », « 3th due date » sous « I pay in by credit card », et les montants de la simulation (50612) comme 50612,00 € ; ordinaux et unité des montants (centimes ?) à confirmer."
    kind: to-confirm
    view: oney
  - text: "« Don et commentaire » : le don choisi (20 €) s'ajoute aux montants affichés de l'échéancier et du moyen (2 020,00 €, acompte 520,00 €) ; à confirmer comme attendu, le thème actuel l'affiche à part."
    kind: to-confirm
    view: don-commentaires
---
