---
id: screen-page-paiement-psp
type: screen
domain: psp-moyens-paiement
title: 'Page de paiement CAPS : affichages propres au PSP (client GM)'
summary: 'Les affichages de la page de paiement CAPS qui dépendent du PSP du moyen choisi : bouton PayPal HiPay, formulaire du PSP dans la page (iframe), adresse de facturation et QR code WeChat Pay.'
lang: fr
description: |
  Les états de la page de paiement (kb://caps/screen-page-paiement) où le moyen choisi ne part pas simplement vers la
  page du PSP : son bouton remplace celui de CAPS (PayPal HiPay), son formulaire s'affiche dans la page (iframe), il
  demande l'adresse de facturation, ou il affiche un QR code (WeChat Pay). Vues dessinées à partir des captures des tests
  E2E, avec des données de test ; le SDK du PSP y est simulé.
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
  - id: bouton-paypal
    title: 'Bouton PayPal HiPay'
    description: 'Avec la fonctionnalité `is_paypal_button_enabled`, le bouton PayPal du SDK HiPay remplace « Go to our payment partner » dès que le formulaire est valide (conditions générales cochées) ; la commande PayPal autorisée part avec le paiement.'
    metadata:
      {
        test: 'gm/paypal-button.e2e.ts › HiPay PayPal button › pays with the PayPal order authorized in the button',
      }
    zones:
      - id: paypal-button
        label: 'PayPal'
        kind: button
        description: 'Le bouton du SDK HiPay (simulé dans le test : « PayPal (stub) »).'
        rules: [RG-001]
  - id: paiement-iframe
    title: 'Formulaire du PSP dans la page'
    description: 'Un moyen affiché en iframe (`display_type: iframe`) : sans bouton de paiement, le formulaire du PSP se charge dans la page dès que le formulaire CAPS est valide ; le PSP pilote ensuite la page (redirection 3-D Secure, annulation).'
    metadata:
      {
        test: 'gm/iframe-payment.e2e.ts › Payment in an iframe › loads the PSP form in the page once the form is valid, without a submit button',
      }
    zones:
      - id: psp-iframe
        label: 'payment-iframe'
        kind: block
        description: 'Le formulaire du PSP (simulé dans le test : « Fake PSP form »).'
        rules: [RG-002]
  - id: adresse-facturation
    title: 'Adresse de facturation'
    description: "Un moyen de paiement par carte qui demande l'adresse de facturation : les champs suivent le schéma du pays et « Same as main traveler » les remplit avec le voyageur principal."
    metadata:
      {
        test: 'gm/billing-address.e2e.ts › Billing address › fills the address with the main traveler and sends it to the payment',
      }
    zones:
      - id: billing-address
        label: 'Billing address'
        kind: block
        description: "Les champs de l'adresse, obligatoires selon le schéma du pays ; changer de pays recharge le schéma."
        rules: [RG-003]
      - id: same-as-traveler
        label: 'Same as main traveler'
        kind: field
        input: true
        description: "Remplit l'adresse avec celle du voyageur principal (fiche client)."
        rules: [RG-003]
  - id: qr-wechat
    title: 'QR code WeChat Pay'
    description: "Avec WeChat Pay, « Continue » affiche un QR code à scanner ; la page suit le statut du paiement et part vers le retour dès qu'il n'est plus en attente."
    metadata:
      {
        test: 'gm/wechat.e2e.ts › WeChat Pay › shows the QR code, waits for the payment and goes to the callback',
      }
    zones:
      - id: qr
        label: 'WeChat Pay QR code'
        kind: block
        description: 'Le QR code du paiement, affiché tant que le statut est en attente.'
        rules: [RG-004]
  - id: chargement
    title: 'Envoi vers le PSP en cours'
    description: "Pendant l'envoi du paiement (ici PayPal), un chargement couvre la page. Si le client revient du PSP avec le bouton « retour » du navigateur, la page restaurée masque ce chargement et le formulaire redevient utilisable."
    metadata:
      {
        test: 'gm/return-from-psp.e2e.ts › the loader is hidden when the page is shown again (back from the PSP)',
      }
    zones:
      - id: loader
        label: 'Chargement'
        kind: block
        description: "Affiché de l'envoi du paiement jusqu'au départ vers le PSP ; masqué au retour par le bouton « retour »."
        rules: [RG-005]
transitions:
  - {
      from: paiement-iframe,
      on: 'annulation du PSP',
      to: 'kb://caps/screen-page-paiement',
      when: 'message CAPS_PAYMENT_REDIRECT_CANCEL : les conditions générales sont décochées et le formulaire du PSP se ferme',
      rules: [RG-002],
    }
  - {
      from: qr-wechat,
      on: 'paiement traité',
      to: 'kb://caps/screen-confirmation-paiement',
      rules: [RG-004],
    }
rules:
  - id: RG-001
    text: 'Avec `is_paypal_button_enabled`, le bouton PayPal HiPay remplace le bouton de paiement une fois le formulaire valide ; avant, le bouton de paiement est grisé. Le paiement part avec la commande PayPal autorisée (`token`).'
    source: 'e2e/specs/gm/paypal-button.e2e.ts'
    zones: [paypal-button]
  - id: RG-002
    text: "Un moyen en iframe n'a pas de bouton de paiement : le paiement est créé et le formulaire du PSP chargé dans la page dès que le formulaire est valide ; le message `CAPS_PAYMENT_REDIRECT` du PSP fait partir la page vers l'adresse donnée, `CAPS_PAYMENT_REDIRECT_CANCEL` décoche les conditions générales et ferme le formulaire du PSP. Seule l'origine de l'application est écoutée."
    source: 'e2e/specs/gm/iframe-payment.e2e.ts'
    zones: [psp-iframe]
  - id: RG-003
    text: "Quand le moyen le demande, l'adresse de facturation suit le schéma du pays, est obligatoire, se remplit avec le voyageur principal et part avec le paiement (`billing_details`)."
    source: 'e2e/specs/gm/billing-address.e2e.ts'
    zones: [billing-address, same-as-traveler]
  - id: RG-004
    text: "WeChat Pay : le QR code reste affiché tant que le statut du paiement est en attente, puis la page part vers l'adresse de retour."
    source: 'e2e/specs/gm/wechat.e2e.ts'
    zones: [qr]
  - id: RG-005
    text: "Un chargement couvre la page pendant l'envoi du paiement ; une page restaurée par le bouton « retour » du navigateur (retour du PSP) le masque."
    source: 'e2e/specs/gm/return-from-psp.e2e.ts'
    zones: [loader]
caveats:
  - text: 'Les captures viennent des tests E2E : données de test, appels simulés, libellés par défaut en anglais (le CMS fournit les libellés réels de chaque langue).'
    kind: e2e
  - text: 'Les champs de carte hébergés par le PSP (Cybersource, HiPay, Ixopay) et Uplift ne sont pas dessinés : ils chargent le SDK du PSP, hors des tests E2E.'
    kind: e2e
  - text: '« Envoi vers le PSP en cours » : le flou du chargement ne couvre pas le dernier moyen de la liste (« Pay with Alipay » reste net) ; à confirmer.'
    kind: to-confirm
    view: chargement
---
