const Store = require('electron-store')
const store = new Store()

// Sauvegarder des données
store.set('user.preferences', {
  theme: 'dark',
  notifications: true
})

// Lire des données
const prefs = store.get('user.preferences')
console.log('Préférences utilisateur :', prefs)
