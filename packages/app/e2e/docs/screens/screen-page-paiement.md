---
id: screen-page-paiement
type: screen
domain: integration-sdk
title: 'Page de paiement CAPS'
summary: "La page de paiement hébergée par CAPS (application web) : le séjour à payer, le choix de l'échéancier, du moyen de paiement et de ses options, les conditions générales de vente, puis l'envoi vers le PSP."
lang: fr
description: |
  La page où le client (émetteur gm) ou le vendeur (go, partners) paie une réservation ou une proposition, ouverte
  par une application Club Med avec l'adresse `/<émetteur>/<booking|proposal>/<id>?locale=…&callback_url=…`. L'en-tête
  rappelle le séjour (village, dates, participants, référence) ; le formulaire du SDK CAPS propose l'échéancier, les
  moyens de paiement éligibles pour l'émetteur et leurs options, puis envoie vers le PSP. Deux profils : le client GM
  paie lui-même sur la page du PSP (PayPal, Alipay, carte…) ; le vendeur GO ou PARTNERS envoie au client un lien de
  paiement (famille VoxPay) et choisit toujours le contact (e-mail, SMS, téléphone pendant un appel). Les vues sont
  dessinées à partir des captures des tests E2E, avec des données de test (village Chamonix Mont-Blanc, dossier
  1234567) : les libellés sont ceux par défaut, en anglais, quand le CMS ne fournit pas les siens.
tags: [caps, paiement, e2e]
related:
  - 'kb://caps/screen-confirmation-paiement'
  - 'kb://caps/paiement-page-caps-client'
  - 'kb://caps/paiement-page-caps-vendeur'
written-from: 'cm-payment c86c2d4 (@clubmed/app 1.0.0, suite Playwright packages/app/e2e)'
checks: 0
metadata:
  application: 'Application web CAPS (packages/app)'
  technology: 'React, SDK @clubmed/caps'
  route: '/:issuer/:type/:id'
  program: 'packages/app/src/pages'
  tests: 'packages/app/e2e/specs'
  captures: 'pnpm --filter @clubmed/app test:e2e:docs'
  external-systems:
    [
      'API CAPS (/rest)',
      'API Club Med (/api)',
      'CMS Directus (caps_content)',
      'OIDC GM, OIDC GO (GO et PARTNERS)',
      'PSP',
    ]
views:
  - id: formulaire
    title: 'Formulaire de paiement (GM)'
    description: 'Le client GM paie sa réservation, payable en totalité (2 000 €) ou en 2 fois : « Pay in full today » est choisi, « Pay with PayPal » aussi (moyens GM : PayPal, Alipay), les conditions générales de vente sont acceptées ; le bouton « Go to our payment partner » envoie vers le PSP.'
    metadata:
      {
        test: 'gm/full-payment.e2e.ts › Payment in full › pays a GM booking in full and redirects to the PSP',
      }
    zones:
      - id: back
        label: 'Back'
        kind: link
        description: "Retour vers l'application d'origine : l'adresse `back_url` de l'URL de la page."
        rules: [RG-012]
      - id: stay
        label: 'Your stay at:'
        kind: block
        description: 'Le village du séjour payé, lu sur la réservation ou la proposition.'
      - id: summary
        label: 'Résumé du séjour'
        kind: block
        description: 'Pays et village, dates du séjour, participants et référence du dossier (« Reference 1234567 »).'
      - id: schedules
        label: 'Choose the payment schedule'
        kind: block
        description: "Les échéanciers proposés pour l'action de paiement : la totalité (« Pay in full today ») et, s'il existe, l'acompte (« Pay in 2x »). Un seul échéancier est présélectionné."
        rules: [RG-003]
      - id: providers
        label: 'How do you want to pay?'
        kind: block
        description: "Les moyens de paiement éligibles pour l'émetteur, affichés une fois l'échéancier choisi : pour le GM, les moyens payés sur la page du PSP (« Pay with PayPal », « Pay with Alipay »). Un seul moyen est choisi d'office."
        rules: [RG-004, RG-005]
      - id: terms
        label: 'I acknowledge that confirming my booking entails a payment obligation…'
        kind: field
        input: true
        required: true
        description: 'Acceptation des conditions générales de vente, obligatoire avant de payer.'
        rules: [RG-006]
      - id: submit
        label: 'Go to our payment partner'
        kind: button
        description: 'Envoie le paiement (`/rest/payment_redirect`) puis le client vers le PSP. Le libellé dépend du moyen de paiement (« Pay », « Continue »…).'
        rules: [RG-007]
  - id: acompte
    title: 'Acompte et solde'
    description: "« Pay in 2x » choisi : 500 € aujourd'hui puis 1 500 € le 31/10/2027 ; seul l'acompte est payé maintenant."
    metadata:
      {
        test: 'gm/deposit.e2e.ts › Deposit and balance › pays a deposit and shows the balance schedule',
      }
    zones:
      - id: deposit
        label: 'Pay in 2x'
        kind: block
        description: "L'acompte et l'échéance du solde, avec sa date."
        rules: [RG-003]
  - id: montant-libre
    title: 'Montant libre (PAYMENT_PARTIAL)'
    description: "Le client saisit le montant qu'il souhaite payer (« Amount desired by the client »), ici 700 € sur 1 500 € restants."
    metadata:
      {
        test: 'gm/partial-amount.e2e.ts › PAYMENT_PARTIAL: free amount › pays the amount typed by the customer',
      }
    zones:
      - id: amount
        label: 'Amount desired by the client'
        kind: field
        input: true
        required: true
        description: 'Montant à payer, supérieur à 0 et au plus le reste à payer plus la marge de surpaiement autorisée.'
        rules: [RG-008]
  - id: surpaiement
    title: "Confirmation d'un paiement au-dessus du montant dû"
    over: montant-libre
    description: 'Pop-in « Payment above the due amount » quand le montant saisi dépasse le reste à payer, dans la marge autorisée : « Confirm » paie, « Cancel » laisse le client sur le formulaire.'
    metadata:
      {
        test: 'gm/partial-amount.e2e.ts › PAYMENT_PARTIAL: free amount › asks for a confirmation before paying above the due amount',
      }
    zones:
      - id: overpayment
        label: 'Payment above the due amount'
        kind: block
        description: '« The amount you entered exceeds the amount due. Do you wish to proceed? », boutons « Cancel » et « Confirm ».'
        rules: [RG-008]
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
        rules: [RG-005]
      - id: contact
        label: 'By Email / By SMS'
        kind: field
        input: true
        description: "Le canal du lien : « By Email » (par défaut), « By SMS » ; « By Phone » s'ajoute lors d'un appel (référence d'appel dans l'URL)."
        rules: [RG-009, RG-015]
      - id: email
        label: 'Email address'
        kind: field
        input: true
        description: 'E-mail du client, prérempli depuis sa fiche.'
        rules: [RG-009]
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
        rules: [RG-009]
      - id: mobile
        label: 'Mobile phone'
        kind: field
        input: true
        description: 'Mobile du client (« +33612345678 » dans les données de test), prérempli depuis sa fiche.'
        rules: [RG-009]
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
        rules: [RG-009]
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
        rules: [RG-010]
      - id: same-as-traveler
        label: 'Same as main traveler'
        kind: field
        input: true
        description: "Remplit l'adresse avec celle du voyageur principal (fiche client)."
        rules: [RG-010]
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
        rules: [RG-011]
  - id: erreur-formulaire
    title: 'Formulaire indisponible'
    description: 'Un appel du formulaire (moyens de paiement, échéanciers, action) échoue : « Unable to display the payment form » avec le message du serveur, et « Try again ».'
    metadata:
      { test: 'errors.e2e.ts › Payment API errors › schedules 404: shows the server message' }
    zones:
      - id: form-error
        label: 'Unable to display the payment form'
        kind: message
        description: 'Le message du serveur, ou « An error occurred, please try again later. » sans message.'
        rules: [RG-013]
      - id: try-again
        label: 'Try again'
        kind: button
        description: "Censé relancer le chargement du formulaire ; aujourd'hui sans effet (voir le problème connu)."
        rules: [RG-013]
  - id: erreur-paiement
    title: "Paiement refusé à l'envoi"
    description: "L'envoi du paiement échoue (ici dossier déjà payé) : le message s'affiche sous le formulaire, le client reste sur la page et peut réessayer."
    metadata:
      {
        test: 'errors.e2e.ts › Payment API errors › payment redirect 422: shows the server message and stays on the page',
      }
    zones:
      - id: payment-error
        label: 'This booking is already paid'
        kind: message
        description: 'Le message du serveur, ou « An error occurred, please try again later. » (erreur 500 sans message, coupure réseau).'
        rules: [RG-013]
  - id: sejour-introuvable
    title: 'Séjour introuvable'
    description: "La réservation ou la proposition est inconnue : seul le message brut du serveur s'affiche, sans mise en page ni formulaire (voir le problème connu)."
    metadata:
      {
        test: 'errors.e2e.ts › Stay errors › unknown booking (404): shows the server message instead of the form',
      }
    zones:
      - id: stay-error
        label: 'Booking not found'
        kind: message
        description: "Message du serveur ; « Something went wrong » quand l'API du séjour ne répond pas."
        rules: [RG-014]
transitions:
  - { from: formulaire, on: 'Pay in 2x', to: acompte }
  - {
      from: montant-libre,
      on: 'Go to our payment partner',
      to: surpaiement,
      rules: [RG-008],
      when: 'montant supérieur au reste à payer',
    }
  - { from: surpaiement, on: 'Cancel', to: montant-libre }
  - { from: lien-paiement, on: 'By SMS', to: lien-paiement-sms }
  - {
      from: lien-paiement,
      on: 'By Phone',
      to: paiement-telephone,
      rules: [RG-009],
      when: 'appel en cours et lien carte',
    }
  - { from: formulaire, on: 'Continue', to: qr-wechat, when: 'WeChat Pay' }
  - {
      from: formulaire,
      on: 'Go to our payment partner',
      to: erreur-paiement,
      rules: [RG-013],
      when: "l'envoi du paiement échoue",
    }
  - {
      from: formulaire,
      on: 'retour du PSP',
      to: 'kb://caps/screen-confirmation-paiement',
      when: 'callback_url vers la page de confirmation CAPS',
    }
rules:
  - id: RG-001
    text: "L'adresse de la page doit porter `callback_url` et une locale valide ; sinon la page « invalid parameters » (`/400`) s'affiche, sans connexion ni appel de paiement."
    source: 'e2e/specs/navigation.e2e.ts › Routing'
  - id: RG-002
    text: "Une réservation GM demande la connexion du client (OIDC GM) ; GO et PARTNERS demandent la connexion du vendeur sur OIDC GO (GO et PARTNERS) ; une proposition GM se paie sans connexion. Le client d'une réservation GM est celui du jeton, jamais le `customer_id` de l'URL."
    source: 'e2e/specs/auth.e2e.ts › Login'
  - id: RG-003
    text: "Les échéanciers viennent de `/rest/payment_schedules` ; un seul échéancier est présélectionné, l'acompte affiche le solde et sa date, et le montant de l'échéancier choisi est payé."
    source: 'e2e/specs/gm/schedules.e2e.ts ; gm/deposit.e2e.ts'
    zones: [schedules, deposit]
  - id: RG-004
    text: "Les moyens de paiement s'affichent une fois l'échéancier choisi ; un seul moyen est choisi d'office ; sans moyen éligible, aucun paiement n'est possible."
    source: 'e2e/specs/gm/schedules.e2e.ts ; providers/single-provider.e2e.ts ; providers/no-provider.e2e.ts'
    zones: [providers]
  - id: RG-005
    text: "Le serveur renvoie le catalogue de l'émetteur (`x-issuer-type`), lu sur l'API Club Med avec les identifiants de l'émetteur et complété par le CMS : le GM paie sur la page du PSP (PayPal HiPay, Alipay…) et ne voit jamais les moyens manuels ; GO et PARTNERS envoient un lien de paiement VoxPay (carte, virement SEPA…), jamais PayPal. Le lien PayPal VoxPay (`EVOXPAYPP`), configuré pour les vendeurs dans le CMS : à confirmer."
    source: 'e2e/specs/providers/per-issuer.e2e.ts (règle serveur émulée par le mock ; données CMS lues sur la production, à confirmer en recette)'
    zones: [providers]
  - id: RG-006
    text: 'Payer sans accepter les conditions générales de vente affiche « Please accept the terms and conditions of sale » et ne crée aucun paiement.'
    source: 'e2e/specs/gm/terms-of-sale.e2e.ts'
    zones: [terms]
  - id: RG-007
    text: "Le paiement (`POST /rest/payment_redirect`) porte le dossier, le client, le moyen, le montant, la devise, l'action et `callback_url` ; le navigateur part vers le PSP en GET ou en POST avec les champs du formulaire du PSP."
    source: 'e2e/specs/gm/full-payment.e2e.ts'
    zones: [submit]
  - id: RG-008
    text: "En montant libre (`PAYMENT_PARTIAL`), 0 est refusé (« The amount must be greater than 0 ») ainsi qu'un montant au-delà du reste à payer plus la marge de surpaiement (« The amount cannot exceed the remaining total ») ; dans la marge, une confirmation est demandée."
    source: 'e2e/specs/gm/partial-amount.e2e.ts'
    zones: [amount, overpayment]
  - id: RG-009
    text: "Le vendeur envoie le lien par e-mail (modèle 6, par défaut), par SMS (modèle 4) ou, lors d'un appel et pour la carte seulement, par téléphone (modèle 1, avec la référence et l'uuid de l'appel)."
    source: 'e2e/specs/seller/contact-choice.e2e.ts'
    zones: [contact, email, mobile]
  - id: RG-010
    text: "Quand le moyen le demande, l'adresse de facturation suit le schéma du pays, est obligatoire, se remplit avec le voyageur principal et part avec le paiement (`billing_details`)."
    source: 'e2e/specs/gm/billing-address.e2e.ts'
    zones: [billing-address, same-as-traveler]
  - id: RG-011
    text: "WeChat Pay : le QR code reste affiché tant que le statut du paiement est en attente, puis la page part vers l'adresse de retour."
    source: 'e2e/specs/gm/wechat.e2e.ts'
    zones: [qr]
  - id: RG-012
    text: "Le lien « Back » de l'en-tête mène à `back_url`."
    source: 'e2e/specs/navigation.e2e.ts › Routing › the back link of the header goes to back_url'
    zones: [back]
  - id: RG-013
    text: "Si le chargement du formulaire échoue, il est remplacé par « Unable to display the payment form » et le message du serveur ; si l'envoi du paiement échoue, le message s'affiche et le client reste sur le formulaire, sans partir vers le PSP."
    source: 'e2e/specs/errors.e2e.ts › Payment API errors'
    zones: [form-error, try-again, payment-error]
  - id: RG-014
    text: "Une réservation ou une proposition inconnue affiche le message du serveur à la place de la page ; l'API du séjour en panne affiche « Something went wrong »."
    source: 'e2e/specs/errors.e2e.ts › Stay errors'
    zones: [stay-error]
    metadata: { status: anomaly, issue: 'kb://caps/erreur-sejour-page-brute' }
  - id: RG-015
    text: "Le choix du contact n'apparaît que pour un vendeur (GO, PARTNERS) et un moyen dont `requires_contact_choice` (CMS, par moyen et par langue) contient son émetteur : toute la famille VoxPay (`['GO', 'PARTNERS']`, `['GO']` pour EVOXPAYCYBS en en-MY, en-SG et en-TH), jamais HiPay ; le GM ne le voit jamais."
    source: 'e2e/specs/providers/per-issuer.e2e.ts ; seller/go.e2e.ts ; seller/partners.e2e.ts (données CMS lues sur la production, à confirmer en recette)'
    zones: [contact]
caveats:
  - text: 'Les captures viennent des tests E2E : données de test, appels simulés, libellés par défaut en anglais (le CMS fournit les libellés réels de chaque langue).'
    kind: e2e
  - text: 'Les champs de carte hébergés par le PSP (Cybersource, HiPay, Ixopay) et Uplift ne sont pas dessinés : ils chargent le SDK du PSP, hors des tests E2E.'
    kind: e2e
  - text: "Sur « Formulaire indisponible », le message du serveur apparaît deux fois (dans l'erreur et sous le formulaire) : à confirmer comme anomalie."
    kind: to-confirm
    zones: [form-error]
---
