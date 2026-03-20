# ISHIMURA // DEPLOYMENT_PROCEDURE

Follow these steps to deploy and run the ISHIMURA protocol on your local machine.

## 1. Installation
Ensure you have Node.js and npm installed. Run the following command in the project root:
```bash
npm install
```

## 2. Build
Generate the optimized production build:
```bash
npm run build
```

## 3. Linux Integration (NixOS/Ubuntu/etc.)
The `ishimura.desktop` file is configured to launch the application in a standalone window using Google Chrome.

### Installation of the Shortcut:
```bash
mkdir -p ~/.local/share/applications
cp ishimura.desktop ~/.local/share/applications/
chmod +x ~/.local/share/applications/ishimura.desktop
```

### Note for NixOS:
If you are using NixOS, you can also add this to your `configuration.nix` or use `home-manager` to manage desktop entries.

## 4. Usage
- **Add Objective**: Type in the input field and press `Enter` or click the `+` icon.
- **Cycle Status**: Click on any objective line to cycle through `TODO` -> `PROCESS` -> `STABLE` -> `CRITICAL`.
- **Delete**: Hover over an objective and click the `Trash` icon.
- **Persistence**: All data is saved automatically to `localStorage`.
