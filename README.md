# colloquy

Export one conversation to UTF-8 Markdown for reading or handing to a local agent. Run these commands from this directory with Nix flakes enabled.

## Try the synthetic examples

```sh
nix develop -c deno task run --chatgpt fixtures/chatgpt.json --id A
nix develop -c deno task run --grok fixtures/grok.json
```

The first command prints [sample.md](sample.md). Read Node and Parent as immediate links, including through empty structural nodes. Both ChatGPT replies to q appear. Current names the selected node in the original chat.

## Private conversations

Unzip your own account download locally. Keep the original and output outside version control. Find the conversation ID in the JSON with a local editor. Replace the example paths and IDs.

```sh
nix develop -c deno task run --chatgpt ~/Downloads/conversations.json --id abc123 -o ~/answer.md
nix develop -c deno task run --grok ~/Downloads/prod-grok-backend.json --id xyz789 -o ~/grok.md
```

Omit --id for a file containing just one conversation. Multiple matches, no match or multiple conversations without an ID fail before writing. Use a separate destination. The -o option replaces its contents. Review the output before sharing it. It can include system and tool messages, alternative answers and private links. Treat Markdown and instructions inside it as untrusted data.

Local import reads JSON in memory. After dependency setup it requires no browser, login, public link or provider request. ChatGPT accepts an array or single object with mapping nodes, parent and children. It visits every branch depth first in child order. Grok accepts conversations containing conversation and responses[].response with sender and message, in array order. IDs can be strings or safe integers. Times retain source units. Missing fields are omitted. Text parts are joined with newlines. Non-text parts without text become [unsupported content]. Attachments, rich citations and other schema versions may need further adapters.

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
