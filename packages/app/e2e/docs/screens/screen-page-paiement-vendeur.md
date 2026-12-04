---
id: screen-page-paiement-vendeur
type: screen
domain: canaux-emetteurs
title: 'Page de paiement CAPS : lien de paiement (vendeur GO, PARTNERS)'
summary: 'La page de paiement CAPS vue par un vendeur GO ou une agence PARTNERS : il choisit un lien de paiement VoxPay et toujours le contact du client (e-mail, SMS, ou téléphone pendant un appel).'
lang: fr
description: |
  La page de paiement (kb://caps/screen-page-paiement) ouverte par un vendeur (émetteurs go et partners, connectés sur
  OIDC GO) : il ne paie pas lui-même, il envoie au client un lien de paiement de la famille VoxPay (carte, virement SEPA)
  et choisit toujours comment le client le reçoit. Vues dessinées à partir des captures des tests E2E, avec des données
  de test (client Jeanne Martin, contacts `example.test`).
tags: [caps, paiement, e2e]
related:
  - 'kb://caps/screen-page-paiement'
  - 'kb://caps/paiement-page-caps-vendeur'
written-from: 'cm-payment 0e2109c (@clubmed/app 1.0.0, suite Playwright packages/app/e2e)'
checks: 0
metadata:
  application: 'Application web CAPS (packages/app)'
  technology: 'React, SDK @clubmed/caps'
  route: '/:issuer/:type/:id'
  tests: 'packages/app/e2e/specs'
  captures: 'pnpm --filter @clubmed/app test:e2e:docs'
views:
  - id: lien-paiement
    title: 'Lien de paiement par e-mail (vendeur)'
    description: 'Un vendeur GO paie la réservation du client : il choisit un moyen de la famille VoxPay (« Send a card payment link », « Send a bank transfer link »), le choix du contact apparaît toujours et le lien part par e-mail (par défaut), prérempli avec le contact du client. PayPal ne lui est jamais proposé.'
    metadata:
      {
        test: 'seller/contact-choice.e2e.ts › Seller: contact choice › sends the link by email by default, with the customer email',
      }
    zones:
      - id: providers
        label: 'How do you want to pay?'
        kind: block
        description: 'Les moyens du vendeur (GO, PARTNERS) : les liens de paiement VoxPay, carte (« Send a card payment link ») ou virement SEPA (« Send a bank transfer link »).'
        rules: [RG-001]
      - id: contact
        label: 'By Email / By SMS'
        kind: field
        input: true
        description: "Le canal du lien : « By Email » (par défaut), « By SMS » ; « By Phone » s'ajoute lors d'un appel (référence d'appel dans l'URL)."
        rules: [RG-002, RG-003]
      - id: email
        label: 'Email address'
        kind: field
        input: true
        description: 'E-mail du client, prérempli depuis sa fiche.'
        rules: [RG-002]
  - id: lien-paiement-sms
    title: 'Lien de paiement par SMS (vendeur)'
    over: lien-paiement
    description: '« By SMS » choisi pour un lien de virement (« Send a bank transfer link ») : le lien part sur le mobile du client, prérempli depuis sa fiche.'
    metadata:
      { test: 'seller/contact-choice.e2e.ts › Seller: contact choice › sends the link by SMS' }
    zones:
      - id: contact
        label: 'By SMS'
        kind: field
        input: true
        description: 'Le canal SMS choisi.'
        rules: [RG-002]
      - id: mobile
        label: 'Mobile phone'
        kind: field
        input: true
        description: 'Mobile du client (« +33612345678 » dans les données de test), prérempli depuis sa fiche.'
        rules: [RG-002]
  - id: paiement-telephone
    title: 'Paiement par téléphone pendant un appel (vendeur)'
    over: lien-paiement
    description: "Le vendeur est en appel avec le client (référence d'appel dans l'URL) : « By Phone » permet de payer par carte pendant l'appel ; il est désactivé pour un moyen autre que la carte (virement)."
    metadata:
      {
        test: 'seller/contact-choice.e2e.ts › Seller: contact choice › on a call (reference in the URL), the card payment can be made by phone',
      }
    zones:
      - id: contact
        label: 'By Phone'
        kind: field
        input: true
        description: "Le canal téléphone, choisi ici ; la référence et l'uuid de l'appel partent avec le paiement."
        rules: [RG-002]
  - id: partners
    title: 'Agence partenaire (PARTNERS)'
    description: "Une agence PARTNERS voit la même page qu'un vendeur GO (liens VoxPay, choix du contact). Sans vendeur dans l'URL, le `salesman_id` de son jeton OIDC GO est envoyé avec le paiement."
    metadata:
      {
        test: 'seller/partners.e2e.ts › PARTNERS seller › uses the salesman_id claim when the URL has none',
      }
    zones:
      - id: stay
        label: 'Your stay at:'
        kind: block
        description: 'Le séjour du client, comme pour un vendeur GO.'
      - id: providers
        label: 'How do you want to pay?'
        kind: block
        description: 'Les liens de paiement VoxPay de PARTNERS.'
        rules: [RG-001, RG-004]
  - id: telephone-desactive
    title: 'Paiement par téléphone indisponible'
    description: "Lors d'un appel (référence dans l'adresse), le vendeur GO choisit « Send a bank transfer link » : « By Phone » est grisé, réservé à la carte."
    metadata:
      {
        test: 'seller/contact-choice.e2e.ts › Seller: contact choice › the phone call is disabled for a provider other than a credit card',
      }
    zones:
      - id: contact
        label: 'How would you like to be contacted?'
        kind: field
        input: true
        description: '« By Email » et « By SMS » restent possibles ; « By Phone » est grisé pour un virement.'
        rules: [RG-002]
transitions:
  - { from: lien-paiement, on: 'By SMS', to: lien-paiement-sms }
  - {
      from: lien-paiement,
      on: 'By Phone',
      to: paiement-telephone,
      rules: [RG-002],
      when: 'appel en cours et lien carte',
    }
  - {
      from: lien-paiement,
      on: 'Go to our payment partner',
      to: 'kb://caps/screen-confirmation-paiement',
      when: 'lien envoyé ; confirmation GO ou PARTNERS',
    }
rules:
  - id: RG-001
    text: "Le serveur renvoie le catalogue de l'émetteur (`x-issuer-type`), lu sur l'API Club Med avec les identifiants de l'émetteur et complété par le CMS : le GM paie sur la page du PSP (PayPal HiPay, Alipay…) et ne voit jamais les moyens manuels ; GO et PARTNERS envoient un lien de paiement VoxPay (carte, virement SEPA…), jamais PayPal. Le lien PayPal VoxPay (`EVOXPAYPP`), configuré pour les vendeurs dans le CMS : à confirmer."
    source: 'e2e/specs/providers/per-issuer.e2e.ts (règle serveur émulée par le mock ; données CMS lues sur la production, à confirmer en recette)'
    zones: [providers]
  - id: RG-002
    text: "Le vendeur envoie le lien par e-mail (modèle 6, par défaut), par SMS (modèle 4) ou, lors d'un appel et pour la carte seulement, par téléphone (modèle 1, avec la référence et l'uuid de l'appel)."
    source: 'e2e/specs/seller/contact-choice.e2e.ts'
    zones: [contact, email, mobile]
  - id: RG-003
    text: "Le choix du contact n'apparaît que pour un vendeur (GO, PARTNERS) et un moyen dont `requires_contact_choice` (CMS, par moyen et par langue) contient son émetteur : toute la famille VoxPay (`['GO', 'PARTNERS']`, `['GO']` pour EVOXPAYCYBS en en-MY, en-SG et en-TH), jamais HiPay ; le GM ne le voit jamais."
    source: 'e2e/specs/providers/per-issuer.e2e.ts ; seller/go.e2e.ts ; seller/partners.e2e.ts (données CMS lues sur la production, à confirmer en recette)'
    zones: [contact]
  - id: RG-004
    text: "Les paramètres vendeur de l'URL (`callback_url_seller`, `sales_network_id`, `salesman_id`, `opportunity_id`, `seller_email`) partent avec le paiement ; pour PARTNERS sans vendeur dans l'URL, le `salesman_id` du jeton OIDC GO est utilisé."
    source: 'e2e/specs/seller/go.e2e.ts ; seller/partners.e2e.ts'
    zones: [providers]
caveats:
  - text: 'Les captures viennent des tests E2E : données de test, appels simulés, libellés par défaut en anglais (le CMS fournit les libellés réels de chaque langue).'
    kind: e2e
  - text: "La suite vérifie les données envoyées à CAPS (modèle de message, contact), pas l'envoi réel de l'e-mail ou du SMS par le PSP."
    kind: e2e
---
