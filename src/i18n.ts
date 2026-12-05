export type Lang = 'en' | 'fr';

const dict = {
  en: {
    pickLang: 'Choose your language',
    pickLangSub: 'You can change it anytime from the top right.',
    tagline: 'Make any file as big as you want.',
    drop: 'Drop a file here',
    dropSub: 'or click to browse. Any file type works.',
    privacy: 'Everything happens in your browser. Your files never leave your device.',
    original: 'Original size',
    target: 'Target size',
    presets: 'Quick sizes',
    fill: 'Fill method',
    zeros: 'Zeros',
    zerosSub: 'Fastest, compresses well',
    random: 'Random',
    randomSub: 'Incompressible, slower',
    inflate: 'Inflate file',
    cancel: 'Cancel',
    inflating: 'Inflating…',
    speed: 'Speed',
    ready: 'Your file is ready',
    savedTo: 'Saved as {name}',
    download: 'Download file',
    another: 'Inflate another file',
    remove: 'Remove file',
    errNoFile: 'Add a file first.',
    errNumber: 'Enter a valid target size.',
    errSmaller: 'Target size must be larger than the original ({size}).',
    errFallback: 'This browser can only inflate up to 2 GB. Use Chrome, Edge or Opera for larger files.',
    errGeneric: 'Something went wrong: {msg}',
    newSize: 'Final size',
    added: 'Added',
  },
  fr: {
    pickLang: 'Choisis ta langue',
    pickLangSub: 'Tu pourras la changer à tout moment en haut à droite.',
    tagline: 'Rends n’importe quel fichier aussi gros que tu veux.',
    drop: 'Dépose un fichier ici',
    dropSub: 'ou clique pour parcourir. Tous les types de fichiers fonctionnent.',
    privacy: 'Tout se passe dans ton navigateur. Tes fichiers ne quittent jamais ton appareil.',
    original: 'Taille d’origine',
    target: 'Taille cible',
    presets: 'Tailles rapides',
    fill: 'Méthode de remplissage',
    zeros: 'Zéros',
    zerosSub: 'Le plus rapide, se compresse bien',
    random: 'Aléatoire',
    randomSub: 'Incompressible, plus lent',
    inflate: 'Gonfler le fichier',
    cancel: 'Annuler',
    inflating: 'Gonflage…',
    speed: 'Vitesse',
    ready: 'Ton fichier est prêt',
    savedTo: 'Enregistré sous {name}',
    download: 'Télécharger le fichier',
    another: 'Gonfler un autre fichier',
    remove: 'Retirer le fichier',
    errNoFile: 'Ajoute d’abord un fichier.',
    errNumber: 'Entre une taille cible valide.',
    errSmaller: 'La taille cible doit être supérieure à l’original ({size}).',
    errFallback: 'Ce navigateur ne peut gonfler que jusqu’à 2 Go. Utilise Chrome, Edge ou Opera pour les gros fichiers.',
    errGeneric: 'Une erreur est survenue : {msg}',
    newSize: 'Taille finale',
    added: 'Ajouté',
  },
} as const;

export type Key = keyof typeof dict.en;

let lang: Lang = ((): Lang => {
  try {
    const s = localStorage.getItem('lang');
    return s === 'fr' ? 'fr' : 'en';
  } catch { return 'en'; }
})();

export const hasStoredLang = (): boolean => {
  try { return !!localStorage.getItem('lang'); } catch { return false; }
};
export const getLang = () => lang;
export const setLang = (l: Lang) => {
  lang = l;
  document.documentElement.lang = l;
  try { localStorage.setItem('lang', l); } catch { /* ignore */ }
};
export const t = (k: Key, v: Record<string, string> = {}): string =>
  dict[lang][k].replace(/\{(\w+)\}/g, (_, n) => v[n] ?? '');
