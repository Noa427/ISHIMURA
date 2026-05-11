# ISHIMURA — Deployment

## Desktop (Tauri)

Build native binaries with:

```bash
npm run tauri:build
```

Outputs in `release/`:
- **Windows** — `.exe` portable
- **Linux** — `.deb` and `.AppImage` (dans `release/bundle/`)

## Linux Desktop Integration (NixOS / Ubuntu)

Le dossier `deploy/linux/` contient :

- `ishinomura.desktop` — entrée desktop pour les lanceurs d'applications
- `shell.nix` — shell de développement Nix

### Installer le raccourci desktop

```bash
cp deploy/linux/ishinomura.desktop ~/.local/share/applications/
chmod +x ~/.local/share/applications/ishinomura.desktop
```

Pour NixOS, utiliser `home-manager` ou ajouter à `configuration.nix`.

## CI/CD

Les workflows GitHub Actions sont dans `.github/`. Un push de tag déclenche automatiquement le build Linux et Windows.
