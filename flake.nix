{
  description = "colloquy: dump a Grok share link to text";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";

  outputs = { nixpkgs, ... }:
    let
      systems = [ "x86_64-linux" "aarch64-linux" ];
      forAll = f: nixpkgs.lib.genAttrs systems (s: f nixpkgs.legacyPackages.${s});
    in {
      devShells = forAll (pkgs: {
        default = pkgs.mkShell {
          packages = [ pkgs.deno pkgs.chromium ];
          # Use nix's chromium instead of Playwright's downloaded browsers.
          CHROMIUM_PATH = "${pkgs.chromium}/bin/chromium";
        };
      });
    };
}
