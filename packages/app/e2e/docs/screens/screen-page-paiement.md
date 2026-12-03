---
id: screen-page-paiement
type: screen
domain: integration-sdk
title: 'Page de paiement CAPS (client GM)'
summary: "La page de paiement CAPS du client GM : le séjour, le choix de l'échéancier et du moyen de paiement, les conditions générales de vente, puis l'envoi vers le PSP."
lang: fr
description: |
  La page où le client GM paie lui-même une réservation ou une proposition, ouverte par une application Club Med avec
  l'adresse `/gm/<booking|proposal>/<id>?locale=…&callback_url=…`. L'en-tête rappelle le séjour (village, dates,
  participants, référence) ; le formulaire du SDK CAPS propose l'échéancier, les moyens de paiement éligibles pour le GM
  (payés sur la page du PSP : PayPal, Alipay, carte…), les conditions générales de vente, puis envoie vers le PSP. Les
  vues sont dessinées à partir des captures des tests E2E, avec des données de test (village Chamonix Mont-Blanc,
  dossier 1234567) : les libellés sont ceux par défaut, en anglais, quand le CMS ne fournit pas les siens.
tags: [caps, paiement, e2e]
related:
  - 'kb://caps/screen-confirmation-paiement'
  - 'kb://caps/paiement-page-caps-client'
  - 'kb://caps/paiement-page-caps-vendeur'
  - 'kb://caps/paiement-options-client'
  - 'kb://caps/screen-page-paiement-options'
  - 'kb://caps/screen-page-paiement-psp'
  - 'kb://caps/screen-page-paiement-vendeur'
  - 'kb://caps/screen-page-paiement-erreurs'
  - 'kb://caps/screen-page-paiement-ancien-theme'
written-from: 'cm-payment 0e2109c (@clubmed/app 1.0.0, suite Playwright packages/app/e2e)'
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
  - id: echeancier-unique
    title: 'Un seul échéancier'
    description: "L'action n'a qu'un échéancier (la totalité) : il est choisi d'office, sans le choix « Choose the payment schedule », et les moyens de paiement s'affichent aussitôt."
    metadata:
      { test: 'gm/schedules.e2e.ts › Payment schedule choice › a single schedule is preselected' }
    zones:
      - id: providers
        label: 'How do you want to pay?'
        kind: block
        description: "Les moyens de paiement du GM, affichés sans choix d'échéancier."
        rules: [RG-003, RG-004]
  - id: moyen-unique
    title: 'Un seul moyen de paiement'
    description: "Un seul moyen est éligible (ici Alipay) : il est choisi d'office, sans liste de choix, et « Go to our payment partner » est disponible."
    metadata:
      {
        test: 'providers/single-provider.e2e.ts › Single provider › a single provider is selected without a choice',
      }
    zones:
      - id: provider
        label: 'Pay with Alipay'
        kind: block
        description: 'Le seul moyen éligible, déjà choisi.'
        rules: [RG-004]
  - id: aucun-moyen
    title: 'Aucun moyen de paiement'
    description: "Aucun moyen n'est éligible pour ce séjour et cet émetteur : l'échéancier se choisit mais aucun moyen ni bouton de paiement ne s'affiche, sans message pour le client."
    metadata:
      {
        test: 'providers/no-provider.e2e.ts › No eligible provider › no eligible provider leaves no way to pay',
      }
  - id: cgv-non-acceptees
    title: 'Conditions générales de vente non acceptées'
    description: "Le client paie sans cocher les conditions générales de vente : « Please accept the terms and conditions of sale » s'affiche et aucun paiement n'est créé."
    metadata:
      {
        test: 'gm/terms-of-sale.e2e.ts › Terms and conditions of sale › the terms and conditions of sale must be accepted',
      }
    zones:
      - id: terms-error
        label: 'Please accept the terms and conditions of sale'
        kind: message
        description: 'Message sous la case des conditions générales de vente.'
        rules: [RG-006]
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
  - {
      from: formulaire,
      on: 'Go to our payment partner',
      to: cgv-non-acceptees,
      rules: [RG-006],
      when: 'conditions générales de vente non cochées',
    }
  - {
      from: formulaire,
      on: 'option du moyen',
      to: 'kb://caps/screen-page-paiement-options',
      when: 'plusieurs fois, Oney, don, commentaires',
    }
  - {
      from: formulaire,
      on: 'moyen affiché par le PSP',
      to: 'kb://caps/screen-page-paiement-psp',
      when: 'bouton PayPal, iframe, adresse de facturation, WeChat Pay',
    }
  - {
      from: formulaire,
      on: 'Go to our payment partner',
      to: 'kb://caps/screen-page-paiement-erreurs',
      when: 'chargement ou envoi du paiement en échec',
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
  - id: RG-012
    text: "Le lien « Back » de l'en-tête mène à `back_url`."
    source: 'e2e/specs/navigation.e2e.ts › Routing › the back link of the header goes to back_url'
    zones: [back]
caveats:
  - text: 'Les captures viennent des tests E2E : données de test, appels simulés, libellés par défaut en anglais (le CMS fournit les libellés réels de chaque langue).'
    kind: e2e
  - text: "Les autres états de la page sont dans des écrans voisins (voir related), pour rester sous la taille d'affichage de la base (1 Mo) : options du paiement, affichages du PSP, vendeur, erreurs et ancien thème."
    kind: note
  - text: "« Aucun moyen de paiement » : aucun message n'explique au client pourquoi il ne peut pas payer ; message attendu à confirmer avec le PO Paiement."
    kind: to-confirm
    view: aucun-moyen
---
