---
id: screen-page-paiement-options
type: screen
domain: psp-moyens-paiement
title: 'Page de paiement CAPS : options du paiement (client GM)'
summary: 'Les options que la page de paiement CAPS propose au client GM selon le moyen et la configuration : carte en plusieurs fois, Oney, don à la Fondation et commentaires.'
lang: fr
description: |
  Les états de la page de paiement (kb://caps/screen-page-paiement) où le client GM complète son paiement : le nombre
  d'échéances d'une carte, le paiement fractionné Oney (buy now, pay later), le don à la Fondation d'entreprise Club Med
  et un commentaire. Chaque option dépend du moyen de paiement ou d'une fonctionnalité de la configuration CAPS
  (`/rest/payment_config`). Vues dessinées à partir des captures des tests E2E, avec des données de test.
tags: [caps, paiement, e2e]
related:
  - 'kb://caps/screen-page-paiement'
  - 'kb://caps/paiement-options-client'
  - 'kb://caps/paiement-page-caps-client'
written-from: 'cm-payment 0e2109c (@clubmed/app 1.0.0, suite Playwright packages/app/e2e)'
checks: 0
metadata:
  application: 'Application web CAPS (packages/app)'
  technology: 'React, SDK @clubmed/caps'
  route: '/:issuer/:type/:id'
  tests: 'packages/app/e2e/specs'
  captures: 'pnpm --filter @clubmed/app test:e2e:docs'
views:
  - id: plusieurs-fois
    title: 'Carte en plusieurs fois'
    description: "Un moyen carte avec plusieurs conditions de paiement : le client choisit le type de carte (« Select your card type »), puis le nombre d'échéances (« Select the number of installments », ici 3 X de 666,67 €)."
    metadata:
      {
        test: 'gm/card-installments.e2e.ts › Card installments › pays in 3 installments with a Visa card',
      }
    zones:
      - id: card-type
        label: 'Select your card type'
        kind: field
        input: true
        required: true
        description: 'Le type de carte (Visa…), à choisir en premier.'
        rules: [RG-001]
      - id: installments
        label: 'Select the number of installments'
        kind: field
        input: true
        required: true
        description: "Le nombre d'échéances et leur montant ; grisé tant que le type de carte n'est pas choisi."
        rules: [RG-001]
  - id: oney
    title: 'Paiement fractionné Oney'
    description: 'Oney (buy now, pay later) est proposé à côté des échéanciers quand le montant est dans sa limite ; une fois choisi, la liste des moyens de paiement disparaît et le paiement part chez HiPay (EHIPAYBNPL).'
    metadata:
      {
        test: 'gm/bnpl-oney.e2e.ts › Buy now, pay later › offers Oney when the amount is within its limit and pays with it',
      }
    zones:
      - id: bnpl
        label: 'Oney'
        kind: block
        description: 'La carte Oney, avec « More information » et « Select this option ».'
        rules: [RG-002]
  - id: don
    title: 'Don à la Fondation'
    description: "Sur une réservation (action PAYMENT_RESA), le client peut ajouter un don aux Amis de la Fondation : il active « Make a donation to the Friends of the Foundation », choisit un montant (5 €, 20 €, 50 € ou « Other amount »), accepte les conditions du don et confirme ; le don s'ajoute au paiement."
    metadata: { test: 'gm/donation.e2e.ts › Donation › a preset donation is added to the payment' }
    zones:
      - id: amounts
        label: '5 € / 20 € / 50 €'
        kind: field
        input: true
        description: 'Les montants proposés, ou « Other amount ».'
        rules: [RG-003]
      - id: donation-terms
        label: 'I accept the terms and conditions of my donation'
        kind: field
        input: true
        required: true
        description: 'Obligatoire pour confirmer le don (« Please accept the terms and conditions of your donation » sinon).'
        rules: [RG-003]
  - id: commentaires
    title: 'Commentaires'
    description: 'Quand la fonctionnalité des commentaires est active, ou que le moyen choisi les exige, le client peut écrire un commentaire (« Enter your comments »), envoyé avec le paiement.'
    metadata:
      {
        test: 'gm/comments.e2e.ts › Comments › with the comments feature on, the comment is sent with the payment',
      }
    zones:
      - id: comments
        label: 'Enter your comments'
        kind: field
        input: true
        description: 'Le commentaire du client, envoyé dans `comments`.'
        rules: [RG-004]
transitions:
  - {
      from: oney,
      on: 'Oney',
      to: don,
      when: 'le don disparaît dès que Oney est choisi',
      rules: [RG-003],
    }
rules:
  - id: RG-001
    text: "Un moyen carte qui a plusieurs conditions de paiement demande le type de carte puis le nombre d'échéances ; le nombre d'échéances est obligatoire et part dans `payment_condition_id`."
    source: 'e2e/specs/gm/card-installments.e2e.ts'
    zones: [card-type, installments]
  - id: RG-002
    text: "Oney n'est proposé que si le montant est sous son plafond ; choisi, il remplace la liste des moyens et le paiement part avec `category_payment_method: BuyNowPayLater`."
    source: 'e2e/specs/gm/bnpl-oney.e2e.ts'
    zones: [bnpl]
  - id: RG-003
    text: "Le don n'est proposé que si la fonctionnalité `is_donation_enabled` est active et pour l'action PAYMENT_RESA ; il exige l'acceptation de ses conditions, s'ajoute au paiement (`donation_amount`) et disparaît avec Oney."
    source: 'e2e/specs/gm/donation.e2e.ts'
    zones: [amounts, donation-terms]
  - id: RG-004
    text: "Les commentaires s'affichent si la fonctionnalité `is_comments_enabled` est active, ou pour un moyen qui les exige (`requires_comments`) ; masqués par défaut."
    source: 'e2e/specs/gm/comments.e2e.ts'
    zones: [comments]
caveats:
  - text: 'Les captures viennent des tests E2E : données de test, appels simulés, libellés par défaut en anglais (le CMS fournit les libellés réels de chaque langue).'
    kind: e2e
  - text: "Dans la vue Don, le montant choisi n'apparaît dans le paiement qu'après « Confirm » (bouton « Remove -20 € » ensuite)."
    kind: behaviour
    view: don
---
