# Amethyst Client rebrand report

## Scope completed

The repository was audited and rebranded from Lucid Client / Snowball Client to **Amethyst Client** across the launcher, Minecraft client UI and metadata, website, server copy, documentation, CI labels and artifacts, tests, installer resources, and logos/icons. The existing architecture and feature systems were retained.

The visual direction uses a restrained amethyst/crystal purple identity while preserving the existing clean product language. The generated crystal mark is integrated into the launcher, website, and Minecraft resources:

- `Amethyst.png`
- `brand/amethyst-icon-source.png`
- launcher, website, and client icon assets

## Compatibility intentionally preserved

The following identifiers and paths remain unchanged because renaming them would break existing builds, stored settings, migration behavior, or integrations:

- Java package namespace `dev.snowballclient`
- Fabric mod ID and resource namespace `snowballclient`
- `launcher/src/core/snowball` and its `SnowballCore` technical symbols
- Legacy system properties such as `lucid.apiUrl`, `lucid.skinsDir`, and related debug properties
- Existing launcher data paths such as `SnowballClientLauncher`
- Existing GitHub repository URL `https://github.com/NUMZSY/LUCID`
- Existing public website domain and deployment paths
- Compatibility-sensitive client mixin/config/resource filenames

User-facing copy, release names, website mastheads, download names, and visible product metadata use Amethyst branding.

## Verification

- `git diff --check`: passes
- Launcher TypeScript typecheck: passes
- Launcher tests: **218/218 passed** across 27 test files
- Website and release copy audit: no remaining visible `SNOWBALL`, `SnowballClient-*`, old release-repository, or old badge-copy remnants in the reviewed website/release surfaces
- Minecraft build: **successful** for the Stonecutter `1.21.11` and `26.2` variants with the verified local FreeType dependency workaround; gameplay smoke tests were intentionally skipped with `SNOWBALL_SKIP_GAMETEST=1` during this build.
- Edited JavaScript build/art scripts: syntax checks pass

## Repository state

The reviewed cleanup and rebrand changes are committed from `/home/ubuntu/lucid-audit` and pushed to the configured `origin/main` branch.
