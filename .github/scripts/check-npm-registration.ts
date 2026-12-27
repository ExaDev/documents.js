// npm's own trusted-publishing setup requires an OIDC trusted publisher to be configured on a package's npmjs.com settings page before OIDC publishing from CI can succeed — and that settings page only exists once the package has been published at least once (docs.npmjs.com/trusted-publishers; github.blog's OIDC-GA changelog describes the same one-time bootstrap). A package that has never been published therefore has no trusted publisher to configure, so its very first release-job publish attempt fails outright with a 404 OIDC token exchange error, then ENONPMTOKEN on the token fallback, since this workspace deliberately configures no NPM_TOKEN (see README.md's Releases section). This check catches that gap before it reaches the release job at all (confirmed for pdf-raster-cpu, ExaDev/documents.js, 2026-09-11).
//
// Scoped to the packages a change actually touches, the same way most other tasks here scope to `--affected`: this is a required check, and an unscoped whole-workspace check would mean one still-unregistered package blocks every unrelated change until someone bootstraps it, not just the changes that touch it. `GITHUB_BASE_REF` is set automatically by GitHub Actions on a pull_request event and absent on a push (main) or workflow_dispatch run, which is what this reads to decide between the two: a push to main runs the full, unscoped check, matching how the whole workspace is what actually gates the release job that runs immediately after.
//
// GitHub sets `GITHUB_BASE_REF` for pull_request and pull_request_target events only, so a merge-queue run has none and would otherwise silently fall back to the unscoped whole-workspace check, on every entry in the queue, with the blocking behaviour above restored in the one place it is most expensive. ci.yml passes the merge group's own parent commit as `MERGE_GROUP_BASE_SHA` instead. That is a commit rather than a branch name, and the merge group branch is built directly on top of it, so it is already in the checkout and needs no fetch of its own.
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const PACKAGES_DIR = "packages";

export interface WorkspacePackage {
  name: string;
  directory: string;
  private: boolean;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function readWorkspacePackage(
  packageJsonText: string,
  directory: string,
): WorkspacePackage {
  const parsed: unknown = JSON.parse(packageJsonText);
  if (!isRecord(parsed) || typeof parsed.name !== "string") {
    throw new Error("package.json has no string name");
  }
  return { name: parsed.name, directory, private: parsed.private === true };
}

// Derives the set of workspace package directories a diff touches from the changed file paths alone — a package is in scope if any file under its own packages/<directory>/ changed, not only when its package.json did, since a pull request adding source files to an already-registered-but-still-new package is exactly the case someone is already looking at it and could bootstrap it.
export function touchedPackageDirectories(
  changedPaths: readonly string[],
): ReadonlySet<string> {
  const directories = new Set<string>();
  for (const path of changedPaths) {
    const match = /^packages\/([^/]+)\//.exec(path);
    if (match?.[1] !== undefined) {
      directories.add(match[1]);
    }
  }
  return directories;
}

/** The revision a run's changed-file diff is taken against, and the ref that has to be fetched first to make it resolvable. */
export interface DiffBase {
  /** Revision to diff HEAD against. */
  readonly revision: string;
  /** Branch to fetch from origin before diffing. Absent when the revision is already present in the checkout. */
  readonly fetchBranch?: string;
}

/**
 * Resolves the revision this run's changed-file diff should be taken against from the environment GitHub Actions provides.
 * @param env - The process environment, or an equivalent mapping.
 * @returns The diff base, or `undefined` when nothing scopes this run and the whole workspace is therefore in scope (a push to main, or a workflow_dispatch run).
 */
export function resolveDiffBase(
  env: Readonly<Record<string, string | undefined>>,
): DiffBase | undefined {
  // Checked before GITHUB_BASE_REF so that, if both are ever set at once, the explicit commit wins over a branch name whose tip may have moved on since the merge group was formed.
  const mergeGroupBaseSha = env.MERGE_GROUP_BASE_SHA;
  if (mergeGroupBaseSha !== undefined && mergeGroupBaseSha !== "") {
    return { revision: mergeGroupBaseSha };
  }
  const baseRef = env.GITHUB_BASE_REF;
  if (baseRef !== undefined && baseRef !== "") {
    return { revision: `origin/${baseRef}`, fetchBranch: baseRef };
  }
  return undefined;
}

function git(args: readonly string[]): string {
  return execFileSync("git", args, { encoding: "utf8" });
}

// The codes `pnpm info <name> version --json` reports when the registry holds no version of a name: FETCH_404 for one it has never heard of, PACKAGE_NOT_FOUND for one whose versions have all been unpublished. Both come from pnpm's own view command (pnpm/crates/cli/src/cli_args/view.rs in pnpm/pnpm).
const NOT_FOUND_CODES: ReadonlySet<string> = new Set([
  "ERR_PNPM_FETCH_404",
  "ERR_PNPM_PACKAGE_NOT_FOUND",
]);

// With --json, a failed `pnpm info` writes `{"error": {"code", "message"}}` to stdout. Output that is not that report yields no code, so the caller reports the failure instead of guessing what it meant.
function errorCode(stdout: string): string | undefined {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stdout);
  } catch {
    return undefined;
  }
  if (isRecord(parsed) && isRecord(parsed.error)) {
    const { code } = parsed.error;
    return typeof code === "string" ? code : undefined;
  }
  return undefined;
}

// pnpm info shells out to the configured registry the same way the release job's own publish step resolves it, so this reports the exact registry state the release job will actually meet — rather than duplicating that resolution with a raw fetch against a hardcoded registry URL. The version it prints on success is irrelevant: the only question is whether the package exists at all.
export function isRegisteredOnNpm(name: string): boolean {
  try {
    execFileSync("pnpm", ["info", name, "version", "--json"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    return true;
  } catch (error) {
    const stdout =
      isRecord(error) && typeof error.stdout === "string" ? error.stdout : "";
    const code = errorCode(stdout);
    if (code !== undefined && NOT_FOUND_CODES.has(code)) {
      return false;
    }
    throw new Error(
      `pnpm info ${name} version failed: ${String(error)}\n${stdout}`,
      { cause: error },
    );
  }
}

function readWorkspacePackages(): readonly WorkspacePackage[] {
  return readdirSync(PACKAGES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) =>
      readWorkspacePackage(
        readFileSync(join(PACKAGES_DIR, entry.name, "package.json"), "utf8"),
        entry.name,
      ),
    )
    .filter((pkg) => !pkg.private);
}

function failCheck(message: string): never {
  console.log(`::error::${message}`);
  process.exit(1);
}

function failUnexpected(message: string): never {
  console.log(`::error::${message}`);
  process.exit(2);
}

// Wrapped in a main guard so the pure helpers above stay importable from the test suite: node executes this file directly for real runs, and the unit tests import the helpers without shelling out to git, pnpm, or touching the real workspace.
function main(): void {
  try {
    const packages = readWorkspacePackages();

    const diffBase = resolveDiffBase(process.env);
    let inScope = packages;
    if (diffBase !== undefined) {
      if (diffBase.fetchBranch !== undefined) {
        git(["fetch", "origin", diffBase.fetchBranch]);
      }
      const changed = git([
        "diff",
        "--name-only",
        `${diffBase.revision}...HEAD`,
      ])
        .split("\n")
        .filter((line) => line !== "");
      const touched = touchedPackageDirectories(changed);
      inScope = packages.filter((pkg) => touched.has(pkg.directory));
      if (inScope.length === 0) {
        console.log(
          "No workspace package's files changed against the base of this run; nothing to check.",
        );
        return;
      }
    }

    const unregistered = inScope.filter((pkg) => !isRegisteredOnNpm(pkg.name));

    if (unregistered.length > 0) {
      for (const pkg of unregistered) {
        console.log(
          `${pkg.name} has never been published to npm, so no trusted publisher can be configured for it yet — its first Release-job publish will fail with an OIDC token exchange 404. Bootstrap it with a one-time manual \`npm publish\` from an authenticated maintainer account (or https://github.com/azu/setup-npm-trusted-publish), then configure trusted publishing on its new npmjs.com settings page per CONTRIBUTING.md's "Adding a package to the workspace" checklist.`,
        );
      }
      failCheck(
        `${String(unregistered.length)} workspace package(s) have never been published to npm.`,
      );
    }

    console.log(
      `All ${String(inScope.length)} publishable workspace package(s) checked are already registered on npm.`,
    );
  } catch (error) {
    failUnexpected(`npm registration check crashed: ${String(error)}`);
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main();
}
