import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isRecord,
  isRegisteredOnNpm,
  readWorkspacePackage,
  resolveDiffBase,
  touchedPackageDirectories,
} from "./check-npm-registration";

describe("readWorkspacePackage", () => {
  it("reads a package name and directory from package.json", () => {
    expect(
      readWorkspacePackage('{"name": "pdf-raster-cpu"}', "pdf-raster-cpu"),
    ).toEqual({
      name: "pdf-raster-cpu",
      directory: "pdf-raster-cpu",
      private: false,
    });
  });

  it("reads private: true", () => {
    expect(
      readWorkspacePackage('{"name": "web", "private": true}', "web"),
    ).toEqual({ name: "web", directory: "web", private: true });
  });

  it("keeps the directory separate from a scoped package name", () => {
    expect(readWorkspacePackage('{"name": "@exadev/thing"}', "thing")).toEqual({
      name: "@exadev/thing",
      directory: "thing",
      private: false,
    });
  });

  it("throws when the name field is missing", () => {
    expect(() => readWorkspacePackage("{}", "thing")).toThrow(/name/);
  });

  it("throws when the name field is not a string", () => {
    expect(() => readWorkspacePackage('{"name": 1}', "thing")).toThrow(/name/);
  });
});

describe("touchedPackageDirectories", () => {
  it("extracts the package directory from a changed source path", () => {
    const touched = touchedPackageDirectories([
      "packages/pdf-raster-cpu/src/index.ts",
    ]);
    expect(touched.has("pdf-raster-cpu")).toBe(true);
  });

  it("extracts the package directory from a changed package.json alone", () => {
    const touched = touchedPackageDirectories([
      "packages/byte-codec/package.json",
    ]);
    expect(touched.has("byte-codec")).toBe(true);
  });

  it("ignores paths outside packages/", () => {
    const touched = touchedPackageDirectories([
      "README.md",
      ".github/workflows/ci.yml",
    ]);
    expect(touched.size).toBe(0);
  });

  it("ignores a bare packages/ path with no directory beneath it", () => {
    expect(touchedPackageDirectories(["packages/README.md"]).size).toBe(0);
  });

  it("collects every distinct directory across several changed paths", () => {
    const touched = touchedPackageDirectories([
      "packages/byte-codec/src/index.ts",
      "packages/byte-codec/src/crc32.ts",
      "packages/pdf-codec/src/read.ts",
    ]);
    expect([...touched].sort()).toEqual(["byte-codec", "pdf-codec"]);
  });
});

describe("resolveDiffBase", () => {
  it("diffs against the origin copy of the pull request base branch, fetching it first", () => {
    expect(resolveDiffBase({ GITHUB_BASE_REF: "main" })).toEqual({
      revision: "origin/main",
      fetchBranch: "main",
    });
  });

  it("diffs against the merge group parent commit, with nothing to fetch", () => {
    expect(
      resolveDiffBase({ MERGE_GROUP_BASE_SHA: "0123456789abcdef" }),
    ).toEqual({ revision: "0123456789abcdef" });
  });

  it("prefers the merge group commit over a base branch name when both are set", () => {
    expect(
      resolveDiffBase({
        GITHUB_BASE_REF: "main",
        MERGE_GROUP_BASE_SHA: "0123456789abcdef",
      }),
    ).toEqual({ revision: "0123456789abcdef" });
  });

  it("scopes nothing when neither variable is set, so the whole workspace is checked", () => {
    expect(resolveDiffBase({})).toBeUndefined();
  });

  it("treats an empty value as unset, since a skipped expression interpolates to one", () => {
    expect(
      resolveDiffBase({ GITHUB_BASE_REF: "", MERGE_GROUP_BASE_SHA: "" }),
    ).toBeUndefined();
  });
});

describe("isRecord", () => {
  it("accepts a plain object", () => {
    expect(isRecord({})).toBe(true);
  });

  it("rejects an array", () => {
    expect(isRecord([])).toBe(false);
  });

  it("rejects null", () => {
    expect(isRecord(null)).toBe(false);
  });

  it("rejects a primitive", () => {
    expect(isRecord("string")).toBe(false);
  });
});

describe("isRegisteredOnNpm", () => {
  let stubDirectory: string | undefined;

  // Puts a `pnpm` on PATH that replays what the real one writes, so the exec plumbing is exercised without a registry.
  function stubPnpm(exitCode: number, stdout: string): void {
    stubDirectory = mkdtempSync(join(tmpdir(), "stub-pnpm-"));
    const stub = join(stubDirectory, "pnpm");
    writeFileSync(
      stub,
      `#!/bin/sh\ncat <<'OUTPUT'\n${stdout}\nOUTPUT\nexit ${String(exitCode)}\n`,
    );
    chmodSync(stub, 0o755);
    vi.stubEnv("PATH", `${stubDirectory}${delimiter}${process.env.PATH ?? ""}`);
  }

  function errorReport(code: string, message: string): string {
    return JSON.stringify({ error: { code, message } });
  }

  afterEach(() => {
    vi.unstubAllEnvs();
    if (stubDirectory !== undefined) {
      rmSync(stubDirectory, { recursive: true });
      stubDirectory = undefined;
    }
  });

  it("is true when pnpm info succeeds", () => {
    stubPnpm(0, '"1.0.0"');
    // A name the real registry does not have, so only the stub can answer true.
    expect(isRegisteredOnNpm("zz-only-the-stub-knows-this")).toBe(true);
  });

  it("is false when the registry has never heard of the name", () => {
    stubPnpm(
      1,
      errorReport(
        "ERR_PNPM_FETCH_404",
        "GET https://registry.npmjs.org/thing: Not Found - 404",
      ),
    );
    expect(isRegisteredOnNpm("thing")).toBe(false);
  });

  it("is false when every version of the name was unpublished", () => {
    stubPnpm(
      1,
      errorReport(
        "ERR_PNPM_PACKAGE_NOT_FOUND",
        "No versions available for thing because it was unpublished",
      ),
    );
    expect(isRegisteredOnNpm("thing")).toBe(false);
  });

  it("throws on any other error code, rather than reading it as unpublished", () => {
    stubPnpm(
      1,
      errorReport(
        "ERR_PNPM_FETCH_500",
        "GET https://registry.npmjs.org/E404: Internal Server Error - 500",
      ),
    );
    expect(() => isRegisteredOnNpm("E404")).toThrow(/ERR_PNPM_FETCH_500/);
  });

  it("throws when the failure carries no error report", () => {
    stubPnpm(1, "segmentation fault");
    expect(() => isRegisteredOnNpm("thing")).toThrow(/segmentation fault/);
  });
});
