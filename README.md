# 🟩 bHiVE WhatsApp Guard

**Your Privacy. Your Control.**

[![Download Matrix Edition](https://img.shields.io/badge/DOWNLOAD-MATRIX_EDITION-00FF41?style=for-the-badge&logo=googlechrome&logoColor=00FF41&labelColor=000000)](../../releases/download/v0.0.1/bHiVE-WhatsApp-Guard-v0.0.1.zip)

[View pre-release and release notes](../../releases/tag/v0.0.1) · **v0.0.1 — Pre-release**



> A Matrix-inspired Chrome extension for WhatsApp Web — combining visual privacy, cinematic message decoding, digital rain, screen locking and everyday productivity tools.

![Version](https://img.shields.io/badge/version-0.0.1-00e676?style=flat-square)
![Chrome](https://img.shields.io/badge/Chrome-Manifest%20V3-00e676?style=flat-square)
![React](https://img.shields.io/badge/React-TypeScript-00e676?style=flat-square)
![Status](https://img.shields.io/badge/status-early%20development-00e676?style=flat-square)

## Overview

bHiVE WhatsApp Guard transforms the everyday WhatsApp Web interface into a black-and-neon-green control environment inspired by the Matrix aesthetic. Conceal messages from casual onlookers, reveal them with interactive decoding animations, customize your workspace and temporarily lock the interface behind a four-digit PIN.

The extension runs locally in Chrome. No separate backend, database or bHiVE account is required.

**Current version:** `0.0.1` — early development and testing.

## The Matrix experience

| Feature | Experience |
| --- | --- |
| Matrix dashboard | Black surfaces, neon-green typography, terminal-style controls and glowing status indicators |
| Digital rain | Animated streams of Japanese-style characters, letters and numbers |
| Matrix Decode | Scrambled message characters progressively resolve into readable text from the first character to the last |
| Interactive hover reveal | Supported text and media become visible when hovered over, with automatic concealment when the pointer leaves |
| Matrix lock screen | Full-viewport digital rain surrounding a clean, centered PIN box |
| Matrix chat theme | Black-and-green WhatsApp Web surfaces with monospace styling |
| Expanded dashboard | Open the control panel in a separate browser tab for a wider, responsive workspace |

### Matrix Decode in action

```text
CONCEALED     →  ア7K0ネ1カX9サ0
DECODING      →  Hello, ア7K0ネ
REVEALED      →  Hello, how are you?
MOUSE LEAVES  →  カ0X7ネ1ア9サ0
```

The decoding effect uses a Canvas overlay rather than rewriting the original message text. It is a visual animation, not cryptographic encryption. Supported media uses blur-based reveal instead of character decoding. Reduced-motion preferences are respected by the animation modules.

## Features

### Privacy protection

- Master enable/disable control.
- Blur contact and group names, profile pictures and recent message previews.
- Conceal supported conversation text, images, videos, documents and other message containers.
- Media-only blur, typing-area blur and conversation-header blur.
- Adjustable blur intensity (2–20 px).
- Reveal on hover, including Matrix Decode for supported message text.
- Dynamic reapplication of privacy rules as the WhatsApp interface changes.

### Screen lock

- Four-digit numeric PIN, including leading zeros.
- Centered, masked PIN entry.
- Local salted PBKDF2 PIN hashing.
- Manual locking and configurable inactivity-based locking.
- Keyboard shortcut: `Alt + Shift + L` inside WhatsApp Web.
- Full-screen Matrix rain outside the login box.
- PIN change and removal controls.

### Appearance and productivity

- Matrix, AMOLED, Dark, Light and Default chat themes.
- Custom local wallpaper and message font size.
- Quick Replies: save, copy and delete reusable messages.
- Contact notes and local labels.
- Reminders with browser notifications.
- Export/import backup and restore privacy defaults.
- English and partial Bangla localization.

## Installation guide — for users

### Requirements

- Desktop Google Chrome 120 or later (manifest minimum; a current Chrome release is recommended).
- A connected WhatsApp Web session.
- A trusted copy of the compiled extension ZIP.

### Install from a release ZIP

1. Download the compiled [bHiVE-WhatsApp-Guard-v0.0.1.zip](../../releases/download/v0.0.1/bHiVE-WhatsApp-Guard-v0.0.1.zip) using the Matrix Edition download button above. If the asset is not yet available, check the [Releases page](../../releases). Do not download the automatically generated Source code (zip) archive.
2. Extract it to a permanent local folder. The folder you select must directly contain `manifest.json`.
3. Open Chrome and navigate to `chrome://extensions/`.
4. Enable **Developer mode**.
5. Select **Load unpacked**, then select the extracted folder.
6. Pin **bHiVE WhatsApp Guard** using Chrome's Extensions menu.
7. Open [WhatsApp Web](https://web.whatsapp.com/) and refresh the page.
8. Click the extension icon to open the Matrix dashboard.

No Node.js or source-code installation is required for users of the compiled package. Do not delete or move the extracted folder while the extension is installed. Unpacked installation is intended for trusted testers; Chrome Web Store publication is not included in this release.

## Using the extension

### 1. Activate Matrix mode

Open the extension → **Theme** → **Chat surface theme** → **Matrix**. The popup already uses the Matrix appearance; this setting applies it to supported WhatsApp Web surfaces. Select **Default** to restore the original chat appearance. Use **Digital rain ON/OFF** to control the popup header animation, or **Expand dashboard** for a larger workspace.

### 2. Enable privacy and interactive decoding

Open **Privacy**, enable bHiVE Guard, and switch on the privacy options you need. For the Matrix text animation, enable **Blur conversation messages** and **Reveal on hover**. Adjust blur intensity to your preference.

Hover over a supported message to watch its characters decode progressively. Move the pointer away to conceal it again. For persistent concealment, disable Reveal on hover. Use the separate profile-photo and contact-name options to hide identifying details. Coverage depends on WhatsApp's current markup; test with non-sensitive content before relying on it.

### 3. Lock the screen

Open **Lock**, enter a new four-digit PIN and select **Set PIN**. Configure the inactivity timeout if desired (Off, 1, 5, 10, 15 or 30 minutes). Select **Lock now**, or press `Alt + Shift + L` while focused on WhatsApp Web. Enter the PIN in the centered box and select **Unlock**. The overlay and its digital rain disappear on unlock.

If migrating from an older build with a longer PIN, use the Lock tab to change it to four digits before locking. The screen lock is a local visual overlay, not account authentication or protection against a person with browser access.

### 4. Use productivity tools

| Task | Instructions |
| --- | --- |
| Quick Replies | Tools → enter a message → Add reply → Copy → paste into a chat and send manually |
| Contact notes | Tools → enter a contact reference, optional label and note → Save note; use Edit/Delete to manage entries |
| Reminders | Tools → enter reminder text and a future date/time → Add reminder; allow browser notifications if needed |
| Wallpaper | Theme → select a supported local image; remove it to restore the background |
| Font size | Theme → adjust the message font size slider |
| Backup | Backup → Export backup; use Import backup to restore a compatible JSON file |
| Language | Backup → select English or Bangla (translation coverage is partial) |

Quick Replies are manual templates, **not automatic replies**. Notes and labels are local references, not changes to WhatsApp's contact records. Backup files may contain private information in plain text; store them securely. The PIN is excluded from the backup.

## Technology stack

| Component | Technology |
| --- | --- |
| Extension platform | Chrome Manifest V3 |
| Interface | React, TypeScript, CSS |
| Build | Vite, esbuild |
| Animations | HTML5 Canvas, CSS animations |
| Browser integration | Content scripts, MutationObserver, service worker |
| Storage | Chrome local extension storage |
| PIN hashing | Web Crypto API / PBKDF2 |
| Code quality | ESLint, Prettier |

## Developer guide

### Setup

Clone your repository using its GitHub clone URL, open the project folder in VS Code, and install dependencies. Use a Node.js version supported by the project's installed Vite release.

```powershell
npm install
npm run dev
```

The development server previews the popup UI; Chrome APIs and live WhatsApp integration require the installed extension.

### Format, validate and build

```powershell
npm run format
npx tsc --noEmit -p tsconfig.app.json
npx tsc -b
npm run lint
npm run build
```

If the format script is missing in a fresh checkout, install Prettier and configure it:

```powershell
npm install -D prettier
npm pkg set 'scripts.format=prettier --write src'
```

The build script should compile TypeScript, build the Vite popup and bundle the extension scripts. If needed, restore it with:

```powershell
npm pkg set 'scripts.build=tsc -b && vite build && node scripts/build-extension.mjs'
npm install --package-lock-only
```

Load the generated `dist/` folder through `chrome://extensions/`. After every build, reload the extension and refresh WhatsApp Web.

### Create a distributable release ZIP (Windows PowerShell)

```powershell
npm run build
Compress-Archive -Path .\dist\* -DestinationPath .\bHiVE-WhatsApp-Guard-v0.0.1.zip -Force
```

Share the compiled ZIP, not `node_modules/` or the entire source repository. Keep the manifest at the root of the archive. Manual updates require replacing the extracted files and reloading the extension.

### Project structure

```text
bhive-whatsapp-guard/
├── public/
│   ├── icons/
│   └── manifest.json
├── scripts/
│   └── build-extension.mjs
├── src/
│   ├── background/service-worker.ts
│   ├── components/Toggle.tsx
│   ├── content/
│   │   ├── modules/
│   │   │   ├── privacy.ts
│   │   │   ├── matrixDecode.ts
│   │   │   ├── lockRain.ts
│   │   │   └── extras.ts
│   │   ├── index.ts
│   │   ├── privacy.css
│   │   └── selectors.ts
│   ├── popup/
│   │   ├── App.tsx
│   │   ├── App.css
│   │   ├── Matrix.css
│   │   └── Tools.tsx
│   ├── shared/extras.ts
│   ├── storage/settings.ts
│   ├── types/settings.ts
│   ├── index.css
│   └── main.tsx
├── index.html
├── package.json
├── vite.config.ts
└── README.md
```

## Permissions and privacy

| Permission | Purpose |
| --- | --- |
| `storage` | Save preferences, PIN hash, templates, notes and reminders locally |
| `alarms` | Schedule reminders |
| `notifications` | Display reminder notifications |
| `https://web.whatsapp.com/*` | Apply visual privacy, themes, screen lock and interactive animations |

The extension is designed to process the visible WhatsApp interface locally, without a separate remote processing service. Visual concealment does not remove messages from the DOM, prevent screenshots in all circumstances, secure the WhatsApp account or replace WhatsApp's end-to-end encryption. A four-digit PIN is not a strong security boundary. Disabling or removing the extension can bypass its visual controls. Uninstalling can remove locally stored extension data.

## Troubleshooting

| Issue | Suggested action |
| --- | --- |
| Chrome cannot load extension | Extract the ZIP and select the directory containing `manifest.json` |
| Features do not activate | Enable the extension and master toggle, then refresh WhatsApp Web |
| Matrix Decode does not appear | Enable conversation blur and hover reveal; test with a simple text message |
| Some avatars or messages stay visible | WhatsApp markup may have changed; report the affected element |
| Animation is disabled | Check OS reduced-motion settings and popup animation control |
| Theme looks inconsistent | Return to Default, refresh, then reapply the theme; disable conflicting extensions |
| Reminders do not appear | Check browser/system notifications and ensure Chrome can run |
| PIN autofill suggestions appear | Browser/password-manager behavior can override autocomplete hints |
| Build fails | Run TypeScript and ESLint checks, then report the exact terminal error |

## Roadmap

Planned features (not part of the current release):

- **bHiVE Stealth:** panic mode, smart reveal, focus mode and privacy profiles.
- **Matrix Studio:** selectable reveal animations, rain speed, density, custom coded names and colors.
- **Advanced Shield:** improved PIN feedback and temporary lockout controls.
- **Cyber HUD:** floating privacy controls inside WhatsApp Web.
- **Productivity:** direct quick-reply insertion and shortcut expansion.
- **Automation:** evaluate officially supported automatic reply options.
- **Release readiness:** compatibility testing, privacy audit and Chrome Web Store preparation.

## Contributing and feedback

Report bugs through the repository's Issues section if enabled. Include the extension version, Chrome version, steps to reproduce, expected and actual behavior, and relevant console errors. Redact private chats, names, phone numbers and PINs from screenshots and logs.

The project remains at `0.0.1` during initial manual testing. Future Chrome Web Store updates will require increasing the manifest version.

## License and disclaimer

No open-source license is asserted here. Refer to the repository's LICENSE file if one is provided. bHiVE WhatsApp Guard is an independent project and is not affiliated with, endorsed by or sponsored by WhatsApp or Meta. The Matrix-inspired aesthetic is a visual design reference. This early development release is provided for testing; live compatibility and privacy behavior must be verified before relying on it.

---

**bHiVE WhatsApp Guard** · **Your Privacy. Your Control.**

`SYSTEM ONLINE // MATRIX MODE`
