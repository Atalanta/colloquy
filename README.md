# colloquy

Export one conversation to UTF-8 Markdown for reading or handing to a local agent. Run these commands from this directory with Nix flakes enabled.

## Private Grok conversations

Unzip the account export locally. Select one conversation by ID or omit
--id for a single chat. Keep private files outside version control.

```sh
nix develop -c deno task run --grok fixtures/grok.json
nix develop -c deno task run --grok ~/Downloads/prod-grok-backend.json --id xyz789 -o ~/grok.md
```

## Grok share links

```sh
nix develop -c deno task run https://grok.com/share/EXAMPLE
nix develop -c deno task run https://grok.com/share/EXAMPLE --headed -o ~/share.md
nix develop -c deno task run https://grok.com/share/EXAMPLE --html -o ~/debug.html
```

The Nix shell supplies Chromium via CHROMIUM_PATH. Markdown retains ## User and ## Grok sections with added provenance. The browser collects virtualized rows by key and vertical position. Only exposed DOM data is available. Slow rendering or changed selectors can lose rows. The 500-window limit fails explicitly. HTML mode dumps the current DOM for debugging.

## Development

Run `nix develop -c deno test -A` for synthetic CLI tests including local Chromium, or `turnstile check` on committed HEAD. Add a provider by returning Conversation from a new extractor, wiring its input in main.ts and adding a fixture test. The shared renderer in conversation.ts has no browser or filesystem dependencies.

## Copying to the Windows clipboard (WSL)

The output is UTF-8. `clip.exe` decodes stdin using the console code page (437 here), which mangles non-ASCII (`δ` → `╬┤`). Send it UTF-16LE instead:

```sh
nix develop -c deno task run https://grok.com/share/EXAMPLE | iconv -f utf-8 -t utf-16le | clip.exe
```
