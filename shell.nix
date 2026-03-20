{ pkgs ? import <nixpkgs> {} }:

pkgs.mkShell {
  buildInputs = [
    pkgs.nodejs_20
    pkgs.git
    pkgs.gh
  ];

  shellHook = ''
    echo ""
    echo "--- PROTOCOLE ISHIMURA ACTIVÉ ---"
    echo "Node.js $(node -v) est prêt pour le déploiement."
    echo ""
  '';
}
