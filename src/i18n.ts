// Textes de l'app. L'anglais fait référence : le français doit fournir exactement les mêmes clés.
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const FR_MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
const pick = (names: string[]) => (m: string, year = false) => names[Number(m.slice(5, 7)) - 1] + (year ? ` ${m.slice(0, 4)}` : '');
const digits = (c: number, sep: string, point: string) => {
  const n = Math.abs(c);
  return String(Math.floor(n / 100)).replace(/\B(?=(\d{3})+$)/g, sep) + point + String(n % 100).padStart(2, '0');
};
const enMonth = pick(EN_MONTHS), frMonth = pick(FR_MONTHS), day = (iso: string) => Number(iso.slice(8, 10));

const en = {
  month: enMonth, monthIn: (m: string) => enMonth(m), date: (iso: string) => `${day(iso)} ${enMonth(iso)}`,
  euro: (c: number) => `${c < 0 ? '−' : ''}€${digits(c, ',', '.')}`,
  dec: (c: number) => (c ? String(c / 100) : ''),
  tabs: ['Month', 'Expenses', 'To settle', 'My month'], tabAccount: 'Account',
  tapRow: 'Tap a line to see its details here.', loading: 'Loading', loadFailed: 'Data unavailable', saveFailed: (e: string) => `Could not save: ${e}`, closeMessage: 'Close message',
  tagline: 'Expenses for two, settled every month.', firstName: 'First name', email: 'Email', password: 'Password',
  resetSent: 'If an account exists, an email is on its way.', createMine: 'Create my account', signIn: 'Sign in', haveAccount: 'I already have an account', createAccount: 'Create an account', forgot: 'Forgot password', google: 'Continue with Google', googleConfirm: 'Google will ask you to choose your account to confirm.',
  needName: 'Enter your first name.', needLogin: 'Enter your email and password.', needEmail: 'Enter your email first.',
  firstQ: 'Are you the first one here?', firstHint: 'Create the couple, then send the code to your partner.', createCouple: 'Create our couple',
  codeQ: 'Got a code?', codeField: '8-character code', join: 'Join', signOut: 'Sign out',
  waitTitle: 'Your other half is missing', waitHint: 'Once they have an account, this code will link you both:', sendCode: 'Send the code', shareCode: (c: string) => `Join me on Beaver with the code ${c}`,
  errors: {
    'auth/invalid-credential': 'Wrong email or password.', 'auth/wrong-password': 'Wrong password.', 'auth/user-not-found': 'Wrong email or password.', 'auth/email-already-in-use': 'An account already uses this email.',
    'auth/weak-password': 'The password needs at least 6 characters.', 'auth/invalid-email': 'This email is not valid.', 'auth/network-request-failed': 'No internet connection.', 'auth/too-many-requests': 'Too many attempts. Try again in a few minutes.',
    unavailable: 'No internet connection.', 'permission-denied': 'Request refused. This couple may already be complete.', 'bad-code': 'This code does not exist or was already used.',
    'bad-percents': 'Parts must be positive and add up to 100%.', 'month-taken': 'One of the planned months is already settled.', offline: 'You need an internet connection for this.',
    'auth/user-mismatch': 'This is not the Google account you signed in with.', 'auth/account-exists-with-different-credential': 'An account already uses this email. Sign in with your password.',
  } as Record<string, string>,
  prevMonth: 'Previous month', nextMonth: 'Next month', myAccount: 'My account',
  prepareMonth: (m: string) => `Set up ${m}`, prepareHint: 'Salaries and fixed bills are copied from last month. Just change what is different.', prepareButton: 'Set up the month',
  owes: (a: string, b: string) => `${a} owes ${b}`, even: 'You are even', transferred: 'Transfer done', transferBy: (m: string) => `To transfer at the end of ${m}`,
  addExpense: 'Add an expense', fixedSplit: (v: string) => `Fixed bills split by salary: ${v}`, percent: (p: number) => `${p}%`,
  calculation: 'How it adds up', groups: { fixed: 'Fixed bills', shared: 'Groceries and home', leisure: 'Leisure', plan: 'In instalments' }, of: (v: string) => `of ${v}`,
  reopen: 'Reopen the month', markDone: 'Mark as transferred', editFixed: 'Edit salaries and fixed bills',
  inTimes: (n: number, who: string) => `In ${n} payment${n > 1 ? 's' : ''}, paid by ${who}`, prorata: 'By salary', prorataLow: 'by salary', forWho: (n: string) => `for ${n}`, paidByLow: (n: string) => `paid by ${n}`,
  filters: { tout: 'All', fixe: 'Fixed', courses: 'Groceries', maison: 'Home', loisirs: 'Leisure' }, fixedPaidBy: (n: string) => `Fixed, paid by ${n}`, noExpense: 'No expenses here yet.',
  toSettle: 'To settle', instalments: 'In instalments', noPlan: 'No repayment in progress.', planProgress: (n: number, t: number) => `${n} of ${t} payments made, still due`,
  noDate: 'No date', nothingWaiting: 'Nothing waiting.', paidBy: (n: string) => `Paid by ${n}`, settleIn: (m: string) => `Settle in ${m}`, done: 'Paid off', doneIn: (m: string) => `Paid off in ${m}`,
  parts: ['Bills, groceries and home', 'Leisure', 'In instalments', 'Savings', 'Left'], breakdown: (n: string) => `Monthly breakdown for ${n}`, over: 'Over budget', left: 'Left', needSalary: 'Set up the month with salaries to see the breakdown.',
  badAmount: 'Enter an amount such as 150 or 150.50.', vault: 'My savings', vaultHint: (v: string) => `Only you can see this. Total put aside: ${v}`, vaultField: (m: string) => `Put aside in ${m} (€)`, vaultSave: 'Put aside', vaultPrivate: (n: string) => `${n}’s savings are private, so they are not deducted here.`,
  monthPart: (i: number) => `Month ${i} (%)`, addMonth: 'Add a month', removeMonth: 'Remove a month', total100: 'Total: 100%', totalNot: (n: number) => `Total: ${n}%, it must be 100%`,
  confirmDelete: 'Yes, delete', keep: 'Keep', deleteExpense: 'Delete expense', where: 'Where?', searchSource: 'Search or create a source', createSourceQ: (n: string) => `Create “${n}”`, chooseIcon: 'Choose an icon', createSource: 'Create source',
  sources: { video: 'Video games', clothes: 'Clothes', vinyl: 'Vinyl', concert: 'Concert', train: 'Train', plane: 'Flight', restaurant: 'Restaurant', sport: 'Sport' } as Record<string, string>,
  deleted: 'Expense deleted', lockedHint: (m: string) => `The ${m} transfer is already done. Reopen that month to edit this expense.`, badExpense: 'Enter an amount such as 49.90.', needLabel: 'Give the expense a name.', badDay: (n: number) => `The day must be between 1 and ${n}.`,
  alreadyDone: (m: string) => `The ${m} transfer is already done.`, owesNothingHere: (n: string) => `${n} owes nothing here: change “For whom?”.`, editExpense: 'Edit expense', newExpense: 'New expense', planLocked: 'A repayment was already transferred, so the amount and split can no longer change.',
  amount: 'Amount (€)', zero: '0.00', chooseSource: 'Choose a source', source: 'Source', name: 'Name', day: 'Day', category: 'Category', paidByField: 'Paid by', whoFor: 'For whom?', whenField: 'Settle when?', later: 'Later', several: 'Instalments',
  willOwe: (n: string, v: string) => `${n} will owe ${v}`, owesNothing: (n: string) => `${n} owes nothing`, countedLater: 'Counted once you pick a month', spreadFrom: (m: string) => `Spread from ${m}`, inTransfer: (m: string) => `In the ${m} transfer`, save: 'Save', submitExpense: 'Add expense',
  paidRepaid: (a: string, b: string) => `Paid by ${a}, repaid by ${b}`, nOf: (m: string, i: number, n: number) => `${m}, ${i} of ${n}`, transferredShort: 'Transferred', late: 'Late', thisTransfer: 'In this month’s transfer', planned: 'Planned',
  remaining: (v: string) => `${v} left`, allRepaid: 'Fully repaid', remainingHint: 'You can finish early or change the parts.', closed: 'This expense is closed.', settleRest: (m: string) => `Pay the rest in ${m}`, editParts: 'Change the remaining parts', splitFrom: (v: string, m: string) => `Spread ${v} from ${m}`, apply: 'Apply',
  fixedDefaults: ['Rent', 'Electricity', 'Internet'], monthLocked: 'The transfer is already done. Reopen the month to edit its bills.', badFixed: 'An amount is not valid. Write for example 850.40.', needFixedName: 'Every bill needs a name.', editMonth: (m: string) => `Edit ${m}`, copiedFrom: (m: string) => `Copied from ${m}. Just change what is different.`,
  salaryOf: (n: string) => `${n}’s salary (€)`, fixedBills: 'Fixed bills', fixedHint: 'Split in proportion to salaries.', remove: (n: string) => `Remove ${n}`, addFixed: 'Add a fixed bill', openMonth: (m: string) => `Open ${m}`, back: 'Back',
  pending: 'Waiting to be sent', offline: 'Offline', offlineN: (n: number) => `Offline, ${n} waiting`, offlineHint: 'You can carry on: everything is kept on this device. Once you are back online, your changes go to the cloud and your partner sees them. Lines still waiting show a small cloud.',
  nameDetail: 'First name', nameSaved: 'Name saved.', saveName: 'Save name', changeIt: 'Change it', currentPw: 'Current password', newPw: 'New password', repeatPw: 'Repeat new password', pwShort: 'The new password needs at least 6 characters.', pwDiffer: 'The two new passwords do not match.', pwSaved: 'Password changed.', changePw: 'Change password',
  bug: 'Report a bug', bugDetail: 'Or suggest an idea', bugField: 'What happened?', bugSent: (v: string, d: string) => `Sent with your message: version ${v}, ${d}. No expenses are attached.`, thanks: 'Thank you, noted.', bugPublic: 'You can also follow it on GitHub. That page is public, so leave out names and amounts.', bugGithub: 'Open an issue on GitHub', send: 'Send',
  deleteAccount: 'Delete my account', deleteHint: (n: string) => `Your access, profile and savings are erased for good. ${n} keeps the shared expenses.`, pwConfirm: 'Password to confirm', deleteForever: 'Delete permanently',
  coupleWith: (n: string) => `In a couple with ${n}`, language: 'Language', colours: 'Colours', palettes: { foret: 'Forest', ecorce: 'Bark', riviere: 'River', baies: 'Berries' } as Record<string, string>, chosen: (n: string) => `${n}, selected`,
  profile: 'Profile and security', help: 'Help', online: 'Connected to the cloud', nPending: (n: number) => `${n} change${n > 1 ? 's' : ''} waiting to be sent`, nonePending: 'Nothing waiting to be sent',
  session: 'Session', signOutWarn: (n: number) => `${n} change${n > 1 ? 's have' : ' has'} not been sent yet. Sending resumes when you sign back in with this account on this device.`, signOutAnyway: 'Sign out anyway', stay: 'Stay signed in', version: (v: string) => `Beaver, version ${v}`,
};
export type Dict = typeof en;

const fr: Dict = {
  month: frMonth, monthIn: m => frMonth(m).toLowerCase(), date: iso => `${day(iso)} ${frMonth(iso).toLowerCase()}`,
  euro: c => `${c < 0 ? '−\u00a0' : ''}${digits(c, '\u00a0', ',')}\u00a0€`,
  dec: c => (c ? String(c / 100).replace('.', ',') : ''),
  tabs: ['Mois', 'Dépenses', 'À régler', 'Mon mois'], tabAccount: 'Compte',
  tapRow: 'Touche une ligne pour voir son détail ici.', loading: 'Chargement', loadFailed: 'Données inaccessibles', saveFailed: e => `Enregistrement refusé : ${e}`, closeMessage: 'Fermer le message',
  tagline: 'Les dépenses à deux, réglées chaque mois.', firstName: 'Prénom', email: 'E-mail', password: 'Mot de passe',
  resetSent: 'Si un compte existe, un e-mail vient de partir.', createMine: 'Créer mon compte', signIn: 'Se connecter', haveAccount: 'J’ai déjà un compte', createAccount: 'Créer un compte', forgot: 'Mot de passe oublié', google: 'Continuer avec Google', googleConfirm: 'Google te demandera de choisir ton compte pour confirmer.',
  needName: 'Indique ton prénom.', needLogin: 'Indique ton e-mail et ton mot de passe.', needEmail: 'Indique d’abord ton e-mail.',
  firstQ: 'Tu es la première personne ?', firstHint: 'Crée le couple, puis envoie le code à l’autre.', createCouple: 'Créer notre couple',
  codeQ: 'Tu as reçu un code ?', codeField: 'Code à 8 caractères', join: 'Rejoindre', signOut: 'Se déconnecter',
  waitTitle: 'Il ne manque plus que l’autre moitié', waitHint: 'Une fois son compte créé, ce code reliera vos deux comptes :', sendCode: 'Envoyer le code', shareCode: c => `Rejoins-moi sur Beaver avec le code ${c}`,
  errors: {
    'auth/invalid-credential': 'E-mail ou mot de passe incorrect.', 'auth/wrong-password': 'Mot de passe incorrect.', 'auth/user-not-found': 'E-mail ou mot de passe incorrect.', 'auth/email-already-in-use': 'Un compte existe déjà avec cet e-mail.',
    'auth/weak-password': 'Le mot de passe doit faire au moins 6 caractères.', 'auth/invalid-email': 'Cet e-mail n’est pas valide.', 'auth/network-request-failed': 'Pas de connexion internet.', 'auth/too-many-requests': 'Trop d’essais. Réessaie dans quelques minutes.',
    unavailable: 'Pas de connexion internet.', 'permission-denied': 'Action refusée. Ce couple est peut-être déjà complet.', 'bad-code': 'Ce code n’existe pas ou a déjà servi.',
    'bad-percents': 'Les parts doivent être positives et faire 100 %.', 'month-taken': 'Un des mois prévus est déjà viré.', offline: 'Il faut une connexion internet pour cette action.',
    'auth/user-mismatch': 'Ce n’est pas le compte Google utilisé pour te connecter.', 'auth/account-exists-with-different-credential': 'Un compte utilise déjà cet e-mail. Connecte-toi avec ton mot de passe.',
  },
  prevMonth: 'Mois précédent', nextMonth: 'Mois suivant', myAccount: 'Mon compte',
  prepareMonth: m => `Préparer ${m}`, prepareHint: 'Salaires et charges fixes sont repris du mois précédent. Tu corriges ce qui change.', prepareButton: 'Préparer le mois',
  owes: (a, b) => `${a} doit à ${b}`, even: 'Vous êtes quittes', transferred: 'Virement fait', transferBy: m => `À virer fin ${m}`,
  addExpense: 'Ajouter une dépense', fixedSplit: v => `Charges fixes au prorata des salaires : ${v}`, percent: p => `${p} %`,
  calculation: 'Le calcul', groups: { fixed: 'Charges fixes', shared: 'Courses et maison', leisure: 'Loisirs', plan: 'En plusieurs fois' }, of: v => `sur ${v}`,
  reopen: 'Rouvrir le mois', markDone: 'Marquer comme viré', editFixed: 'Modifier salaires et charges fixes',
  inTimes: (n, who) => `En ${n} fois, payé par ${who}`, prorata: 'Prorata', prorataLow: 'prorata', forWho: n => `pour ${n}`, paidByLow: n => `payé par ${n}`,
  filters: { tout: 'Tout', fixe: 'Fixes', courses: 'Courses', maison: 'Maison', loisirs: 'Loisirs' }, fixedPaidBy: n => `Fixe, payé par ${n}`, noExpense: 'Aucune dépense ici pour le moment.',
  toSettle: 'À régler', instalments: 'En plusieurs fois', noPlan: 'Aucun remboursement en cours.', planProgress: (n, t) => `${n} paiement${n > 1 ? 's' : ''} sur ${t}, reste dû`,
  noDate: 'Sans date', nothingWaiting: 'Rien en attente.', paidBy: n => `Payé par ${n}`, settleIn: m => `Régler en ${m}`, done: 'Soldés', doneIn: m => `Soldé en ${m}`,
  parts: ['Charges, courses et maison', 'Loisirs', 'En plusieurs fois', 'Coffre', 'Reste'], breakdown: n => `Répartition du mois de ${n}`, over: 'Dépassement', left: 'Reste', needSalary: 'Prépare le mois avec les salaires pour voir la répartition.',
  badAmount: 'Écris un montant comme 150 ou 150,50.', vault: 'Mon coffre', vaultHint: v => `Ce montant n’est visible que par toi. Total mis de côté : ${v}`, vaultField: m => `Mis de côté en ${m} (€)`, vaultSave: 'Mettre de côté', vaultPrivate: n => `Le coffre de ${n} est privé : il n’est pas déduit du reste affiché.`,
  monthPart: i => `Mois ${i} (%)`, addMonth: 'Ajouter un mois', removeMonth: 'Retirer un mois', total100: 'Total : 100 %', totalNot: n => `Total : ${n} %, il faut 100 %`,
  confirmDelete: 'Oui, supprimer', keep: 'Garder', deleteExpense: 'Supprimer la dépense', where: 'Où ?', searchSource: 'Chercher ou créer une source', createSourceQ: n => `Créer « ${n} »`, chooseIcon: 'Choisis une icône', createSource: 'Créer la source',
  sources: { video: 'Jeux vidéo', clothes: 'Vêtements', vinyl: 'Vinyles', concert: 'Concert', train: 'Train', plane: 'Avion', restaurant: 'Restaurant', sport: 'Sport' },
  deleted: 'Dépense supprimée', lockedHint: m => `Le virement de ${m} est déjà fait. Rouvre ce mois pour modifier la dépense.`, badExpense: 'Écris un montant comme 49,90.', needLabel: 'Donne un nom à la dépense.', badDay: n => `Le jour doit être entre 1 et ${n}.`,
  alreadyDone: m => `Le virement de ${m} est déjà fait.`, owesNothingHere: n => `${n} ne doit rien ici : change « Pour qui ? ».`, editExpense: 'Modifier la dépense', newExpense: 'Nouvelle dépense', planLocked: 'Un remboursement est déjà viré : montant et partage ne changent plus.',
  amount: 'Montant (€)', zero: '0,00', chooseSource: 'Choisir une source', source: 'Source', name: 'Nom', day: 'Jour', category: 'Catégorie', paidByField: 'Payé par', whoFor: 'Pour qui ?', whenField: 'À régler quand ?', later: 'Plus tard', several: 'Plusieurs fois',
  willOwe: (n, v) => `${n} devra ${v}`, owesNothing: n => `${n} ne doit rien`, countedLater: 'Compté quand tu choisiras un mois', spreadFrom: m => `Réparti à partir de ${m}`, inTransfer: m => `Dans le virement de ${m}`, save: 'Enregistrer', submitExpense: 'Ajouter la dépense',
  paidRepaid: (a, b) => `Payé par ${a}, remboursé par ${b}`, nOf: (m, i, n) => `${m}, ${i} sur ${n}`, transferredShort: 'Viré', late: 'En retard', thisTransfer: 'Dans le virement du mois', planned: 'Prévu',
  remaining: v => `Reste ${v}`, allRepaid: 'Tout est remboursé', remainingHint: 'Tu peux finir plus tôt ou changer les parts.', closed: 'Cette dépense est clôturée.', settleRest: m => `Solder le reste en ${m}`, editParts: 'Modifier les parts restantes', splitFrom: (v, m) => `Répartir ${v} à partir de ${m}`, apply: 'Appliquer',
  fixedDefaults: ['Loyer', 'EDF', 'Internet'], monthLocked: 'Le virement est déjà fait. Rouvre le mois pour modifier ses charges.', badFixed: 'Un montant n’est pas valide. Écris par exemple 850,40.', needFixedName: 'Chaque charge a besoin d’un nom.', editMonth: m => `Modifier ${m}`, copiedFrom: m => `Repris de ${m}. Corrige seulement ce qui change.`,
  salaryOf: n => `Salaire de ${n} (€)`, fixedBills: 'Charges fixes', fixedHint: 'Partagées au prorata des salaires.', remove: n => `Retirer ${n}`, addFixed: 'Ajouter une charge fixe', openMonth: m => `Ouvrir ${m}`, back: 'Retour',
  pending: 'En attente d’envoi', offline: 'Hors connexion', offlineN: n => `Hors connexion, ${n} en attente`, offlineHint: 'Tu peux continuer : tout est gardé sur cet appareil. Dès qu’internet revient, tes changements partent dans le cloud et l’autre personne les voit. Les lignes en attente portent un petit nuage.',
  nameDetail: 'Prénom', nameSaved: 'Prénom enregistré.', saveName: 'Enregistrer le prénom', changeIt: 'Le changer', currentPw: 'Mot de passe actuel', newPw: 'Nouveau mot de passe', repeatPw: 'Répéter le nouveau', pwShort: 'Le nouveau mot de passe doit faire au moins 6 caractères.', pwDiffer: 'Les deux nouveaux mots de passe sont différents.', pwSaved: 'Mot de passe changé.', changePw: 'Changer le mot de passe',
  bug: 'Signaler un bug', bugDetail: 'Ou proposer une idée', bugField: 'Que s’est-il passé ?', bugSent: (v, d) => `Envoyé avec ton message : version ${v}, ${d}. Aucune dépense n’est jointe.`, thanks: 'Merci, c’est noté.', bugPublic: 'Tu peux aussi le suivre sur GitHub. Cette page est publique : n’y mets ni noms ni montants.', bugGithub: 'Ouvrir un ticket sur GitHub', send: 'Envoyer',
  deleteAccount: 'Supprimer mon compte', deleteHint: n => `Ton accès, ton profil et ton coffre sont effacés pour toujours. Les dépenses communes restent visibles pour ${n}.`, pwConfirm: 'Mot de passe pour confirmer', deleteForever: 'Supprimer définitivement',
  coupleWith: n => `En couple avec ${n}`, language: 'Langue', colours: 'Couleurs', palettes: { foret: 'Forêt', ecorce: 'Écorce', riviere: 'Rivière', baies: 'Baies' }, chosen: n => `${n}, choisie`,
  profile: 'Profil et sécurité', help: 'Aide', online: 'Connecté au cloud', nPending: n => `${n} changement${n > 1 ? 's' : ''} en attente d’envoi`, nonePending: 'Rien en attente d’envoi',
  session: 'Session', signOutWarn: n => `${n} changement${n > 1 ? 's n’ont pas encore été envoyés' : ' n’a pas encore été envoyé'}. L’envoi reprendra quand tu te reconnecteras avec ce compte sur cet appareil.`, signOutAnyway: 'Me déconnecter quand même', stay: 'Rester connecté', version: v => `Beaver, version ${v}`,
};
export const LANGS = { en, fr };
export type Lang = keyof typeof LANGS;
export const LANG_NAMES: [Lang, string][] = [['en', 'English'], ['fr', 'Français']];
/** Traduit une erreur de Firebase ou de l'app ; à défaut, rend son message brut. */
export const errorText = (L: Dict, e: unknown) => { const x = e as { code?: string; message: string }; return L.errors[(x.code ?? '').replace('firestore/', '')] ?? L.errors[x.message] ?? x.message; };
