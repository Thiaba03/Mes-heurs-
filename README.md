# Mes Heures — version finale

## Ouvrir l'application
1. Décompresser le ZIP.
2. Ouvrir le dossier `mes-heures`.
3. Pour profiter de toutes les fonctions, y compris le scanner, démarrer le petit serveur local fourni.

### Sur Mac / Linux
Ouvrir Terminal dans ce dossier, puis :
```sh
python3 lancer.py
```

### Sur Windows
Ouvrir le terminal dans ce dossier, puis :
```bat
py lancer.py
```

Python 3 doit être installé. L'application s'ouvrira dans le navigateur par défaut.
Le serveur écoute uniquement sur votre ordinateur. Pour l'arrêter, appuyez sur Ctrl+C dans le terminal.
Il est également possible d'ouvrir directement index.html pour la saisie et le calcul des heures, mais les navigateurs peuvent bloquer le moteur de reconnaissance des photos en mode fichier local.

## Fonctions incluses
- Animation « Bonjour » à l'ouverture, puis accès automatique au tableau de bord.
- Saisie des horaires du matin et du soir, calculs en direct, suivi hebdomadaire et mensuel.
- Modification et suppression des journées, copie du récapitulatif et export PDF.
- Scanner de fiche par photo ou image, lecture OCR locale, correction et enregistrement des horaires.
- Import de la fiche de décembre 2026.

L'analyse OCR ne transmet pas les photos à un service externe. Les lignes manuscrites peuvent nécessiter des corrections. Vérifiez les horaires avant de les enregistrer.
Les données sont stockées dans le navigateur, et peuvent être séparées entre la version en ligne et celle ouverte sur l'ordinateur. Conservez votre ancienne version et vos récapitulatifs avant un changement d'adresse ou d'appareil.

La version en ligne reste accessible à l'adresse https://mes-heures-apercu-v2.shapedape5.chatgpt.site.

## Technique
HTML, CSS, JavaScript natifs ; OCR Tesseract.js (les fichiers et licences sont inclus dans le dossier ocr). Aucune dépendance externe à charger pour les fonctions de base ou l'analyse OCR lorsque l'application est servie localement.
