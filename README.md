# Amethyst Client

![Amethyst Client](Amethyst.png)

## A cleaner way to play Minecraft

**Amethyst Client** is an open-source Minecraft client and launcher focused on beautiful interfaces, practical quality-of-life tools, smoother performance, and a calm, customizable experience.

It brings your instances, versions, mods, performance settings, skins, screenshots, and client controls together in one place—without turning Minecraft into a cluttered dashboard or a competitive advantage tool.

> Built for customization, accessibility, performance, and everyday play.

## Why Amethyst?

Amethyst is designed to feel polished from the moment you open the launcher to the moment you join a world:

- **A focused launcher** for managing isolated Minecraft instances
- **A refined in-game interface** with an amethyst-inspired visual system
- **Useful tools** for HUD customization, screenshots, skins, storage, chat, and navigation
- **Performance profiles** that make it easier to choose between visual quality and frame rate
- **Cross-version support** for modern and legacy Minecraft installations
- **Transparent behavior** with no combat automation, wall vision, reach changes, aim assistance, or anti-cheat bypasses

Amethyst is a client-side customization project. It is meant to make Minecraft more comfortable and expressive—not to give players an unfair advantage.

## Highlights

### Launcher

- Create, edit, duplicate, and remove isolated instances
- Select Minecraft versions, loaders, Java runtimes, memory, arguments, and window settings per instance
- Install and manage Fabric, Quilt, Forge, and NeoForge profiles where supported
- Browse and install mods from Modrinth with version and loader matching
- Resolve required dependencies before installation
- Import Modrinth `.mrpack` files as independent instances
- Verify downloaded libraries, assets, natives, installers, and client files
- Detect Java installations and download the runtime requested by Minecraft when needed
- Capture game output in real time with readable activity updates
- Detect crashes, crash reports, failed launches, and out-of-memory conditions
- Keep authentication tokens protected by the operating system keychain

### In-game client

- Amethyst radial menu, opened by **Right Shift** by default
- Customizable HUD with coordinates, direction, FPS, ping, armor, memory, keystrokes, CPS, and more
- Fullbright, zoom, freelook, third-person camera, waypoints, potion HUD, and visual controls
- Screenshot utility, container search, item counters, resource-pack and shader-pack tools
- Chat improvements including timestamps, repeat stacking, mention highlighting, and quick copy
- Emote wheel and local cosmetic controls
- Skin library with previews, favorites, rename, delete, and equip support
- Config profiles and module profiles for switching setups quickly
- Liquid-glass, frosted, classic, high-contrast, opacity, scale, accent, and motion settings
- Performance controls for rendering, particles, background FPS, animation, and memory use

### Performance profiles

Choose a starting point instead of tuning every setting by hand:

- **Balanced** for an everyday mix of quality and performance
- **FPS Boost** for smoother gameplay on modest hardware
- **Maximum FPS** for prioritizing frame rate
- **Visual Quality** for keeping more detail and effects enabled

Profiles only manage files and settings they are responsible for, and existing user settings are treated carefully.

## Supported Minecraft versions

The client currently targets:

- Minecraft **1.8.9**
- Minecraft **1.21.11**
- Minecraft **26.2**

The launcher selects the compatible client build for each instance automatically. Minecraft Java Edition and a Microsoft account that owns the game are required for normal online play.

## Getting started

Download the Amethyst launcher for your operating system, create or import an instance, sign in through Microsoft's official login flow, and press **Play**.

For local development, install:

- **Node.js 22 or newer** and npm for the launcher
- **JDK 21 or newer** for the client build
- A desktop environment for running Minecraft and the graphical launcher

### Build the launcher

```bash
cd launcher
npm install
npm run dist
```

Linux packages can be produced with:

```bash
cd launcher
npm run dist:linux
```

Build output is written to `launcher/release/`. Linux builds include AppImage and Debian packages; Windows builds include installer, portable, and archive targets according to the local build configuration.

### Build the Minecraft client

```bash
cd client
./gradlew build buildAndCollect
```

Client jars are collected under `client/build/libs/launcher/`.

Useful development commands include:

```bash
./gradlew :1.21.11:runClient
./gradlew :26.2:runClientGameTest
```

### Validate changes

```bash
cd launcher
npm run typecheck
npm test
```

The project uses automated tests for launcher behavior, client systems, configuration migration, dependency handling, process supervision, and UI flows. Run the relevant checks before opening a pull request.

## Project layout

```text
client/       Fabric client source, shared UI, modules, tests, and version builds
launcher/     Electron + TypeScript launcher and packaging configuration
server/       Optional self-hosted Cloudflare Worker components
website/      Public project website and release pages
brand/        Amethyst visual assets
store/        Store listing copy
README.md     Project documentation
```

## Design principles

Amethyst follows a few simple principles:

1. **Useful over noisy.** Every control should help the player understand or enjoy the game.
2. **Beautiful but readable.** The purple crystal identity supports the interface rather than overwhelming it.
3. **Safe by default.** Account secrets stay protected, downloads are validated, and logs redact tokens.
4. **Respect the game.** Amethyst does not include combat automation, ESP, X-ray, reach modification, aim assistance, player tracking, or anti-cheat bypasses.
5. **Preserve player data.** Instance folders, worlds, screenshots, settings, profiles, and skins should remain portable and recoverable.
6. **Keep compatibility practical.** Internal identifiers that exist for migrations or existing installations are preserved where changing them would damage user data or builds.

## Security and privacy

- Microsoft authentication uses the official login flow with authorization-code PKCE.
- Passwords are entered into Microsoft's login surface rather than the launcher.
- Refresh tokens are encrypted with the operating system keychain when available.
- Access tokens remain in memory and are redacted from logs.
- Downloads use HTTPS and are checked against expected metadata and checksums where available.
- The launcher renderer uses context isolation, sandboxing, a restrictive content policy, and a limited IPC bridge.
- Optional community services are not required for ordinary local Minecraft play.

If you discover a security issue, please follow the private reporting instructions in [`SECURITY.md`](SECURITY.md) rather than opening a public issue with exploit details.

## Contributing

Contributions are welcome. Good first contributions include documentation improvements, accessibility fixes, UI polish, test coverage, performance investigations, and compatibility fixes.

Before submitting a change:

1. Explain the player problem the change solves.
2. Keep the scope focused and avoid replacing working systems unnecessarily.
3. Test the affected launcher or Minecraft version paths.
4. Include screenshots or a short recording for visible UI changes when practical.
5. Confirm that no credentials, private endpoints, or generated local data are included.

Please preserve the project's compatibility behavior when working on stored data, instance layouts, configuration migrations, or version-specific code.

## License

Amethyst Client is released under the [MIT License](LICENSE). The launcher includes Monocraft, which is distributed under the SIL Open Font License; see the font license included with the launcher assets.

Amethyst Client is an independent project and is not affiliated with Mojang Studios or Microsoft.
