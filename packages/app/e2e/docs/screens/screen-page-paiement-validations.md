---
id: screen-page-paiement-validations
type: screen
domain: integration-sdk
title: 'Page de paiement CAPS : étapes et contrôles du formulaire GM'
summary: 'Les états intermédiaires et les contrôles du formulaire de paiement GM : échéancier à choisir, bouton de paiement grisé, montant libre refusé, conditions du don non acceptées, adresse de facturation incomplète.'
lang: fr
description: |
  Ce que montre la page de paiement du client GM avant qu'il puisse payer : les étapes encore à faire (échéancier, moyen)
  et les messages qui bloquent l'envoi du paiement. Le formulaire complet est décrit dans l'écran « Page de paiement
  CAPS » et ses options dans « Page de paiement CAPS : options du client GM ». Vues dessinées à partir des captures des
  tests E2E, avec des données de test.
tags: [caps, paiement, e2e]
related:
  - 'kb://caps/paiement-page-caps-client'
  - 'kb://caps/paiement-options-client'
  - 'kb://caps/screen-page-paiement'
  - 'kb://caps/screen-page-paiement-options'
  - 'kb://caps/screen-page-paiement-psp'
written-from: 'cm-payment 76d479b (@clubmed/app 1.0.0, suite Playwright packages/app/e2e)'
checks: 0
metadata:
  application: 'Application web CAPS (packages/app)'
  technology: 'React, SDK @clubmed/caps'
  route: '/:issuer/:type/:id'
  tests: 'packages/app/e2e/specs/gm'
  captures: 'pnpm --filter @clubmed/app test:e2e:docs'
views:
  - id: echeancier-a-choisir
    title: 'Échéancier à choisir'
    description: "À l'ouverture, avec plusieurs échéanciers, le client doit d'abord en choisir un : « How do you want to pay? » et ses moyens ne sont pas encore affichés."
    metadata:
      {
        test: 'gm/schedules.e2e.ts › Payment schedule choice › the providers show up once a schedule is chosen',
      }
    zones:
      - id: schedules
        label: 'Choose the payment schedule'
        kind: field
        input: true
        description: 'Les échéanciers (« Pay in full today », « Pay in 2x »…), aucun choisi d’office quand il y en a plusieurs.'
        rules: [RG-001]
  - id: bouton-grise
    title: 'Bouton de paiement grisé'
    description: "L'échéancier est choisi et le seul moyen (PayPal, avec le bouton PayPal HiPay activé) est choisi d'office : tant que les conditions générales ne sont pas cochées, « Go to our payment partner » reste grisé et le bouton PayPal n'apparaît pas."
    metadata:
      {
        test: 'gm/paypal-button.e2e.ts › HiPay PayPal button › the submit button is disabled until the form is valid',
      }
    zones:
      - id: providers
        label: 'How do you want to pay?'
        kind: block
        description: 'Les moyens du GM pour cet échéancier, ici un seul, choisi d’office.'
        rules: [RG-001]
      - id: submit-disabled
        label: 'Go to our payment partner'
        kind: button
        description: 'Grisé tant que le formulaire n’est pas valide (conditions générales non cochées).'
        rules: [RG-002]
  - id: montant-nul
    title: 'Montant libre à 0'
    description: 'Avec l’action PAYMENT_PARTIAL, un montant de 0 est refusé : « The amount must be greater than 0 », aucun paiement ne part.'
    metadata:
      { test: 'gm/partial-amount.e2e.ts › PAYMENT_PARTIAL: free amount › rejects an amount of 0' }
    zones:
      - id: amount-error
        label: 'The amount must be greater than 0'
        kind: message
        description: 'Sous le champ du montant, dès qu’il perd le focus.'
        rules: [RG-003]
  - id: montant-trop-eleve
    title: 'Montant libre au-delà du reste à payer'
    description: 'Un montant au-delà du reste à payer et de la marge de surpaiement (1 801 € pour 1 500 € dus et 300 € de marge) est refusé : « The amount cannot exceed the remaining total ».'
    metadata:
      {
        test: 'gm/partial-amount.e2e.ts › PAYMENT_PARTIAL: free amount › rejects an amount above the remaining total and the overpayment allowance',
      }
    zones:
      - id: amount-error
        label: 'The amount cannot exceed the remaining total'
        kind: message
        description: 'Sous le champ du montant ; entre le reste à payer et la marge, une confirmation est demandée à la place.'
        rules: [RG-003]
  - id: don-sans-conditions
    title: 'Don sans ses conditions'
    description: 'Le client choisit un don de 50 € et confirme sans cocher les conditions du don : « Please accept the terms and conditions of your donation », le don n’est pas ajouté.'
    metadata:
      { test: 'gm/donation.e2e.ts › Donation › the donation terms must be accepted to confirm it' }
    zones:
      - id: donation-error
        label: 'Please accept the terms and conditions of your donation'
        kind: message
        description: 'Sous les conditions du don, tant qu’elles ne sont pas cochées.'
        rules: [RG-004]
  - id: adresse-incomplete
    title: 'Adresse de facturation incomplète'
    description: "Le client paie par carte avec seulement le prénom de l'adresse de facturation : aucun message, le premier champ obligatoire vide (« Last Name ») est entouré de rouge et prend le focus ; aucun paiement ne part."
    metadata:
      {
        test: 'gm/billing-address.e2e.ts › Billing address › the required fields must be filled before paying',
      }
    zones:
      - id: billing-required
        label: 'Last Name'
        kind: field
        input: true
        description: 'Le premier champ obligatoire vide, mis en évidence.'
        rules: [RG-005]
transitions:
  - { from: echeancier-a-choisir, on: 'Pay in full today', to: bouton-grise, rules: [RG-001] }
rules:
  - id: RG-001
    text: "Avec plusieurs échéanciers, aucun n'est choisi d'office et les moyens de paiement ne s'affichent qu'une fois l'échéancier choisi."
    source: 'e2e/specs/gm/schedules.e2e.ts'
    zones: [schedules, providers]
  - id: RG-002
    text: "Le bouton de paiement reste grisé tant que le formulaire n'est pas valide (moyen choisi, conditions générales acceptées) ; le bouton PayPal HiPay n'apparaît qu'avec le formulaire valide."
    source: 'e2e/specs/gm/paypal-button.e2e.ts'
    zones: [submit-disabled]
  - id: RG-003
    text: "Le montant libre (PAYMENT_PARTIAL) doit être supérieur à 0 et ne pas dépasser le reste à payer plus la marge de surpaiement ; sinon un message s'affiche sous le champ et aucun paiement ne part."
    source: 'e2e/specs/gm/partial-amount.e2e.ts'
    zones: [amount-error]
  - id: RG-004
    text: "Un don n'est ajouté qu'avec ses conditions acceptées ; sinon « Please accept the terms and conditions of your donation »."
    source: 'e2e/specs/gm/donation.e2e.ts'
    zones: [donation-error]
  - id: RG-005
    text: "Les champs obligatoires de l'adresse de facturation doivent être remplis ; le premier champ vide est mis en évidence et prend le focus, sans message, et aucun paiement ne part."
    source: 'e2e/specs/gm/billing-address.e2e.ts'
    zones: [billing-required]
caveats:
  - text: 'Les captures viennent des tests E2E : données de test, appels simulés, libellés par défaut en anglais (le CMS fournit les libellés réels de chaque langue).'
    kind: e2e
  - text: "« Adresse de facturation incomplète » : aucun message n'explique ce qui manque, seul le champ est mis en évidence ; à confirmer comme attendu."
    kind: to-confirm
    view: adresse-incomplete
  - text: "« Bouton de paiement grisé » : « Please accept the terms and conditions of sale » s'affiche en rouge dès l'ouverture, avant toute action du client ; à confirmer comme attendu."
    kind: to-confirm
    view: bouton-grise
---
