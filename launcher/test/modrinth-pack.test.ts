import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { DownloadManager } from '../src/core/download/DownloadManager.js';
import { InstanceManager } from '../src/core/instance/InstanceManager.js';
import { Launcher } from '../src/core/Launcher.js';
import { createLauncherPaths } from '../src/core/util/paths.js';
import { inspectModrinthPack, installModrinthPackFiles } from '../src/core/mods/ModrinthPack.js';
import { ModManager } from '../src/core/mods/ModManager.js';
import { ModrinthService } from '../src/core/mods/Modrinth.js';
import { makeZip, tempDir } from './helpers.js';

const bytes = Buffer.from('a pinned mod file');
const sha1 = createHash('sha1').update(bytes).digest('hex');
const sha512 = createHash('sha512').update(bytes).digest('hex');

// Mock createModrinthPackDownloader so Launcher.importModrinthPack doesn't make real network requests
vi.mock('../src/core/mods/ModrinthPack.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/core/mods/ModrinthPack.js')>();
  const packBytes = Buffer.from('a pinned mod file');
  return {
    ...actual,
    createModrinthPackDownloader: () => ({
      downloadAll: async (tasks: Array<{ dest: string }>) => {
        for (const t of tasks) {
          writeFileSync(t.dest, packBytes);
        }
      },
    }),
  };
});

function manifest(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    formatVersion: 1,
    game: 'minecraft',
    versionId: '1.0.0',
    name: 'Test Modpack',
    summary: 'A test pack',
    files: [
      {
        path: 'mods/test.jar',
        hashes: { sha1, sha512 },
        downloads: ['https://cdn.modrinth.com/data/test/file.jar'],
        fileSize: bytes.length,
        env: { client: 'required', server: 'required' },
      },
      { path: 'mods/optional.jar', env: { client: 'optional', server: 'optional' } },
      { path: 'mods/server-only.jar', env: { client: 'unsupported', server: 'required' } },
    ],
    dependencies: { minecraft: '1.21.1', 'fabric-loader': '0.16.10' },
    ...overrides,
  };
}

function writePack(index: Record<string, unknown>, extra: Record<string, string | Buffer> = {}): { file: string; root: string } {
  const root = tempDir('amethyst-mrpack-');
  const file = join(root, 'test-pack.mrpack');
  writeFileSync(file, makeZip({ 'modrinth.index.json': JSON.stringify(index), ...extra }));
  return { file, root };
}

function fakeDownloads(payload: Buffer): DownloadManager {
  return new DownloadManager({
    retries: 0,
    fetchImpl: async () => new Response(payload, { status: 200 }),
  });
}

/** Minimal Modrinth HTTP fake for search tests. */
function fakeHttp(get: Record<string, unknown>): { calls: string[]; fetchJson: (url: string) => Promise<unknown> } {
  const calls: string[] = [];
  return {
    calls,
    fetchJson: async (url: string): Promise<unknown> => {
      calls.push(url);
      const key = url.replace('https://api.modrinth.com/v2', '').split('?')[0];
      if (!(key in get)) throw new Error(`HTTP 404 for ${url}`);
      return get[key] as unknown;
    },
  } as unknown as { calls: string[]; fetchJson: (url: string) => Promise<unknown> };
}

describe('Modrinth modpack import', () => {
  it('reads the pack name, Minecraft version and pinned loader version', async () => {
    const { file } = writePack(manifest());
    await expect(inspectModrinthPack(file)).resolves.toMatchObject({
      info: {
        name: 'Test Modpack',
        minecraftVersion: '1.21.1',
        loader: 'fabric',
        loaderVersion: '0.16.10',
      },
      preview: {
        requiredFiles: 1,
        optionalFiles: 1,
        unsupportedFiles: 1,
        requiredBytes: bytes.length,
      },
      indexSha256: expect.stringMatching(/^[a-f0-9]{64}$/),
    });
  });

  it('downloads only required client files and applies client overrides after base overrides', async () => {
    const { file, root } = writePack(manifest(), {
      'overrides/config/settings.txt': 'base',
      'client-overrides/config/settings.txt': 'client',
      'server-overrides/server.properties': 'not for the client',
    });
    const plan = await inspectModrinthPack(file);
    const gameDir = join(root, 'game');
    mkdirSync(gameDir, { recursive: true });
    const result = await installModrinthPackFiles(file, plan.indexSha256, gameDir, fakeDownloads(bytes));

    expect(result).toEqual({ downloaded: 1, optionalSkipped: 1, unsupportedSkipped: 1, overridesInstalled: 2 });
    expect(readFileSync(join(gameDir, 'mods', 'test.jar'))).toEqual(bytes);
    expect(readFileSync(join(gameDir, 'config', 'settings.txt'), 'utf8')).toBe('client');
    expect(() => readFileSync(join(gameDir, 'server.properties'))).toThrow();
  });

  it('rejects traversal paths, unsupported download hosts and missing checksums', async () => {
    const badPath = manifest({ files: [{ path: '../outside.jar', hashes: { sha1, sha512 }, downloads: ['https://cdn.modrinth.com/file.jar'], fileSize: bytes.length }] });
    const badHost = manifest({ files: [{ path: 'mods/unsafe.jar', hashes: { sha1, sha512 }, downloads: ['https://example.com/file.jar'], fileSize: bytes.length }] });
    const badHash = manifest({ files: [{ path: 'mods/nohash.jar', hashes: { sha1 }, downloads: ['https://cdn.modrinth.com/file.jar'], fileSize: bytes.length }] });
    for (const bad of [badPath, badHost, badHash]) {
      const { file } = writePack(bad);
      await expect(inspectModrinthPack(file)).rejects.toThrow();
    }
  });

  it('rejects a file whose SHA-512 does not match even if its SHA-1 matches', async () => {
    const wrongHash = manifest({ files: [{ path: 'mods/test.jar', hashes: { sha1, sha512: '0'.repeat(128) }, downloads: ['https://cdn.modrinth.com/data/test/file.jar'], fileSize: bytes.length }] });
    const { file, root } = writePack(wrongHash);
    const plan = await inspectModrinthPack(file);
    const gameDir = join(root, 'game');
    mkdirSync(gameDir, { recursive: true });
    await expect(installModrinthPackFiles(file, plan.indexSha256, gameDir, fakeDownloads(bytes))).rejects.toThrow(/SHA-512/);
    expect(() => readFileSync(join(gameDir, 'mods', 'test.jar'))).toThrow();
  });

  it('rejects an unsupported mod loader instead of silently creating a broken instance', async () => {
    const { file } = writePack(manifest({ dependencies: { minecraft: '1.21.1', 'unknown-loader': '1.0' } }));
    await expect(inspectModrinthPack(file)).rejects.toThrow(/unsupported dependency/);
  });

  it('installs a modpack into a new directory without touching an existing instance', async () => {
    // Existing instance directory with pre-existing content that must not be modified
    const existingRoot = tempDir('amethyst-existing-');
    const existingMods = join(existingRoot, 'mods');
    mkdirSync(existingMods, { recursive: true });
    writeFileSync(join(existingMods, 'existing-mod.jar'), bytes);
    const existingFile = join(existingMods, 'existing-mod.jar');

    // New instance directory (where the modpack must be installed)
    const newRoot = tempDir('amethyst-new-');
    mkdirSync(newRoot, { recursive: true });

    const { file } = writePack(manifest({
      files: [
        ...(manifest().files as Array<Record<string, unknown>>),
        {
          path: 'mods/new-mod.jar',
          hashes: { sha1, sha512 },
          downloads: ['https://cdn.modrinth.com/data/test/new-mod.jar'],
          fileSize: bytes.length,
          env: { client: 'required', server: 'required' },
        },
      ],
    }));
    const plan = await inspectModrinthPack(file);

    const result = await installModrinthPackFiles(file, plan.indexSha256, newRoot, fakeDownloads(bytes));

    // New directory has the modpack files installed into it
    expect(readFileSync(join(newRoot, 'mods', 'test.jar'))).toEqual(bytes);
    expect(result.downloaded).toBeGreaterThan(0);

    // Existing instance directory is completely unchanged
    expect(readFileSync(existingFile)).toEqual(bytes);
  });

  it('searches modpacks with resourceType and returns hits without any instance', async () => {
    const http = fakeHttp({
      '/search': {
        total_hits: 1,
        hits: [{
          project_id: 'pack1',
          slug: 'test-pack',
          title: 'Test Pack',
          author: 'tester',
          description: 'A test modpack',
          categories: ['modpack', 'fabric'],
          versions: ['1.21.1', '26.2'],
          downloads: 100,
          follows: 5,
          icon_url: null,
          date_modified: '2026-01-01T00:00:00Z',
        }],
      },
    });
    const service = new ModrinthService(http as never, new ModManager());
    const r = await service.search({
      query: 'test',
      loader: 'fabric',
      gameVersion: '1.21.1',
      sort: 'relevance',
      offset: 0,
      limit: 20,
      projectType: 'modpack',
    });
    expect(r.hits).toHaveLength(1);
    expect(r.hits[0]).toMatchObject({ projectId: 'pack1', title: 'Test Pack' });
    const url = http.calls[0];
    expect(url).toContain('project_type%3Amodpack');
  });

  it('importModrinthPack creates a new isolated instance with zero existing instances', async () => {
    // Zero instances - empty temp dir
    const root = tempDir('amethyst-zero-instances-');
    const manager = new InstanceManager(root);
    expect((await manager.list())).toHaveLength(0);

    const { file } = writePack(manifest());
    const plan = await inspectModrinthPack(file);

    // Stub settings
    const settings = {
      get: () => ({
        downloads: { concurrency: 1, retries: 0 },
        java: { defaultMaxMemoryMb: null },
      }),
    } as any;

    // Download manager for pack file downloads
    const downloads = new DownloadManager({
      retries: 0,
      fetchImpl: async () => new Response(bytes, { status: 200 }),
    });

    // Stub SnowballCore: no Amethyst build found, ensure is a no-op
    const core = {
      registry: { find: () => null },
      ensure: async () => {},
    } as any;

    // Stub all other Launcher constructor dependencies
    const versions = {} as any;
    const java = {} as any;
    const mods = {} as any;
    const modrinth = {} as any;
    const curseforge = {} as any;
    const loaders = {} as any;
    const auth = {} as any;
    const processes = {} as any;
    const skins = {} as any;
    const activity = { reporter: () => () => {} } as any;
    const options = { launcherVersion: '1.0.0' } as any;
    const paths = createLauncherPaths(root);

    // Construct Launcher bypassing the private constructor
    const launcher = Object.create(Launcher.prototype) as Launcher;
    (launcher as any).paths = paths;
    (launcher as any).settings = settings;
    (launcher as any).downloads = downloads;
    (launcher as any).versions = versions;
    (launcher as any).java = java;
    (launcher as any).instances = manager;
    (launcher as any).mods = mods;
    (launcher as any).modrinth = modrinth;
    (launcher as any).curseforge = curseforge;
    (launcher as any).core = core;
    (launcher as any).loaders = loaders;
    (launcher as any).auth = auth;
    (launcher as any).processes = processes;
    (launcher as any).skins = skins;
    (launcher as any).activity = activity;
    (launcher as any).options = options;

    const config = await launcher.importModrinthPack(file, 'Test Pack');

    // A new isolated instance was created
    const instances = await manager.list();
    expect(instances).toHaveLength(1);
    expect(instances[0].config.name).toBe('Test Pack');
    expect(instances[0].config.minecraftVersion).toBe(plan.info.minecraftVersion);
    expect(instances[0].config.loader).toBe(plan.info.loader);
    expect(config.id).toBe(instances[0].config.id);
  });

  it('imports a modpack targeting a different version than an existing instance', async () => {
    // Existing instance on a different Minecraft version
    const root = tempDir('amethyst-existing-instance-');
    const manager = new InstanceManager(root);
    await manager.create({
      name: 'Existing Instance',
      minecraftVersion: '1.20.1',
      loader: 'fabric',
      loaderVersion: '0.16.10',
      memory: { minMb: 1024, maxMb: 2048 },
      performanceProfile: 'none',
    });

    // Modpack targeting a different version
    const { file } = writePack(manifest({
      dependencies: { minecraft: '1.21.4', 'fabric-loader': '0.16.10' },
    }));
    const plan = await inspectModrinthPack(file);
    expect(plan.info.minecraftVersion).toBe('1.21.4');

    // Stub settings
    const settings = {
      get: () => ({
        downloads: { concurrency: 1, retries: 0 },
        java: { defaultMaxMemoryMb: null },
      }),
    } as any;

    // Download manager for pack file downloads
    const downloads = new DownloadManager({
      retries: 0,
      fetchImpl: async () => new Response(bytes, { status: 200 }),
    });

    // Stub SnowballCore: no Amethyst build found, ensure is a no-op
    const core = {
      registry: { find: () => null },
      ensure: async () => {},
    } as any;

    // Stub all other Launcher constructor dependencies
    const versions = {} as any;
    const java = {} as any;
    const mods = {} as any;
    const modrinth = {} as any;
    const curseforge = {} as any;
    const loaders = {} as any;
    const auth = {} as any;
    const processes = {} as any;
    const skins = {} as any;
    const activity = { reporter: () => () => {} } as any;
    const options = { launcherVersion: '1.0.0' } as any;
    const paths = createLauncherPaths(root);

    // Construct Launcher bypassing the private constructor
    const launcher = Object.create(Launcher.prototype) as Launcher;
    (launcher as any).paths = paths;
    (launcher as any).settings = settings;
    (launcher as any).downloads = downloads;
    (launcher as any).versions = versions;
    (launcher as any).java = java;
    (launcher as any).instances = manager;
    (launcher as any).mods = mods;
    (launcher as any).modrinth = modrinth;
    (launcher as any).curseforge = curseforge;
    (launcher as any).core = core;
    (launcher as any).loaders = loaders;
    (launcher as any).auth = auth;
    (launcher as any).processes = processes;
    (launcher as any).skins = skins;
    (launcher as any).activity = activity;
    (launcher as any).options = options;

    const config = await launcher.importModrinthPack(file, 'Modpack Instance');

    // The new instance uses the modpack's version, not the existing instance's version
    const instances = await manager.list();
    expect(instances).toHaveLength(2);

    const existing = instances.find((i) => i.config.name === 'Existing Instance');
    const imported = instances.find((i) => i.config.name === 'Modpack Instance');
    expect(existing).toBeDefined();
    expect(existing!.config.minecraftVersion).toBe('1.20.1'); // unchanged
    expect(imported).toBeDefined();
    expect(imported!.config.minecraftVersion).toBe('1.21.4'); // modpack's version
    expect(imported!.config.loader).toBe('fabric');
    expect(config.id).toBe(imported!.config.id);
  });
});
