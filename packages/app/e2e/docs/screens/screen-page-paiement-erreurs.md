---
id: screen-page-paiement-erreurs
type: screen
domain: statuts-erreurs
title: 'Page de paiement CAPS : erreurs'
summary: "Ce qu'affiche la page de paiement CAPS quand quelque chose échoue : chargement du formulaire, envoi du paiement, séjour introuvable, adresse de paiement invalide, connexion OIDC."
lang: fr
description: |
  Les états d'erreur de la page de paiement (kb://caps/screen-page-paiement), pour tous les émetteurs (gm, go,
  partners). Plusieurs sont des problèmes connus : le message est brut ou générique, sans mise en page ni action pour en
  sortir. Vues dessinées à partir des captures des tests E2E, avec des données de test et des erreurs simulées.
tags: [caps, paiement, e2e]
related:
  - 'kb://caps/screen-page-paiement'
  - 'kb://caps/reessayer-sans-effet'
  - 'kb://caps/erreur-sejour-page-brute'
  - 'kb://caps/erreur-connexion-sans-message'
written-from: 'cm-payment 0e2109c (@clubmed/app 1.0.0, suite Playwright packages/app/e2e)'
checks: 0
metadata:
  application: 'Application web CAPS (packages/app)'
  technology: 'React, SDK @clubmed/caps'
  route: '/:issuer/:type/:id'
  tests: 'packages/app/e2e/specs'
  captures: 'pnpm --filter @clubmed/app test:e2e:docs'
views:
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
        rules: [RG-001]
      - id: try-again
        label: 'Try again'
        kind: button
        description: "Censé relancer le chargement du formulaire ; aujourd'hui sans effet (voir le problème connu)."
        rules: [RG-001]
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
        rules: [RG-001]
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
        rules: [RG-002]
  - id: parametres-invalides
    title: 'Adresse de paiement invalide'
    description: "L'adresse de la page n'a pas `callback_url`, ou sa locale est invalide : l'application part sur `/400?error=invalid_parameters` sans connexion ni appel de paiement, mais n'affiche que « Something went wrong », sans en-tête ni explication."
    metadata:
      {
        test: 'navigation.e2e.ts › Routing › a payment URL without callback_url is rejected as invalid',
      }
  - id: erreur-connexion
    title: 'Connexion refusée ou en panne'
    description: "OIDC GM (client) ou OIDC GO (GO, PARTNERS) refuse la connexion, échoue à délivrer le jeton ou ne répond pas : la page n'affiche que « Something went wrong », sans message de connexion ni bouton pour se reconnecter (voir le problème connu)."
    metadata:
      {
        test: 'auth.e2e.ts › Login errors › the IdP denies the authorization › stays on the sign-in callback without calling the payment API',
      }
    zones:
      - id: login-error
        label: 'Something went wrong'
        kind: message
        description: "Le message générique de l'application, seul sur la page."
        rules: [RG-004]
  - id: erreur-paiement-defaut
    title: 'Paiement en échec, sans message du serveur'
    description: "L'envoi du paiement échoue sans message (erreur 500 sans corps, coupure réseau) : « An error occurred, please try again later. » s'affiche sous le formulaire et le client reste sur la page."
    metadata:
      {
        test: 'errors.e2e.ts › Payment API errors › payment redirect 500 without a body: shows the default message',
      }
    zones:
      - id: payment-error
        label: 'An error occurred, please try again later.'
        kind: message
        description: 'Le message par défaut, quand le serveur ne donne pas de message.'
        rules: [RG-001]
  - id: proposition-introuvable
    title: 'Proposition introuvable'
    description: "La proposition est inconnue : comme pour une réservation, seul le message brut du serveur s'affiche (« Proposal not found »), sans formulaire."
    metadata:
      {
        test: 'errors.e2e.ts › Stay errors › unknown proposal (404): shows the server message instead of the form',
      }
    zones:
      - id: stay-error
        label: 'Proposal not found'
        kind: message
        description: 'Message du serveur, seul sur la page.'
        rules: [RG-002]
  - id: sejour-indisponible
    title: 'API du séjour indisponible'
    description: "L'API du séjour répond en erreur sans message : la page n'affiche que « Something went wrong »."
    metadata:
      {
        test: 'errors.e2e.ts › Stay errors › stay API down (500 without body): shows the generic error',
      }
    zones:
      - id: stay-error
        label: 'Something went wrong'
        kind: message
        description: "Le message générique de l'application, seul sur la page."
        rules: [RG-002]
  - id: page-introuvable
    title: 'Page inconnue'
    description: "Une adresse inconnue de l'application (`/gm/unknown`) n'affiche que « 404 not found », sans en-tête ni lien de retour."
    metadata: { test: 'navigation.e2e.ts › Routing › an unknown page shows "not found"' }
    zones:
      - id: not-found
        label: '404 not found'
        kind: message
        description: 'Le texte brut de la page introuvable.'
        rules: [RG-005]
transitions:
  - {
      from: erreur-formulaire,
      on: 'Try again',
      to: erreur-formulaire,
      rules: [RG-001],
      when: "l'erreur réapparaît : le chargement n'est pas relancé",
    }
rules:
  - id: RG-001
    text: "Si le chargement du formulaire échoue, il est remplacé par « Unable to display the payment form » et le message du serveur ; si l'envoi du paiement échoue, le message s'affiche et le client reste sur le formulaire, sans partir vers le PSP."
    source: 'e2e/specs/errors.e2e.ts › Payment API errors'
    zones: [form-error, try-again, payment-error]
  - id: RG-002
    text: "Une réservation ou une proposition inconnue affiche le message du serveur à la place de la page ; l'API du séjour en panne affiche « Something went wrong »."
    source: 'e2e/specs/errors.e2e.ts › Stay errors'
    zones: [stay-error]
    metadata: { status: anomaly, issue: 'kb://caps/erreur-sejour-page-brute' }
  - id: RG-003
    text: "L'adresse de la page doit porter `callback_url` et une locale valide ; sinon l'application part sur `/400?error=invalid_parameters`, sans connexion ni appel de paiement, et n'affiche que « Something went wrong »."
    source: 'e2e/specs/navigation.e2e.ts › Routing'
    metadata: { status: anomaly }
  - id: RG-004
    text: "Un échec de connexion (autorisation refusée, échange du jeton en erreur, découverte OIDC indisponible) n'affiche que « Something went wrong », sans formulaire ni appel de paiement."
    source: 'e2e/specs/auth.e2e.ts › Login errors'
    zones: [login-error]
    metadata: { status: anomaly, issue: 'kb://caps/erreur-connexion-sans-message' }
  - id: RG-005
    text: "Une adresse inconnue de l'application affiche « 404 not found » ; sur une session neuve (sans paramètres de paiement mémorisés), la page reste sur le chargement."
    source: 'e2e/specs/navigation.e2e.ts › Routing'
    zones: [not-found]
caveats:
  - text: 'Les captures viennent des tests E2E : données de test, appels simulés, libellés par défaut en anglais (le CMS fournit les libellés réels de chaque langue).'
    kind: e2e
  - text: "Sur « Formulaire indisponible », le message du serveur apparaît deux fois (dans l'erreur et sous le formulaire) : à confirmer comme anomalie."
    kind: to-confirm
    view: erreur-formulaire
  - text: "« Adresse de paiement invalide » : aucune page dédiée n'existe pour `/400` ; message attendu à confirmer avec le PO Paiement."
    kind: to-confirm
    view: parametres-invalides
  - text: '« Page inconnue » : texte brut sans mise en page, et chargement sans fin sur une session neuve ; comportement attendu à confirmer avec le PO Paiement.'
    kind: to-confirm
    view: page-introuvable
---
