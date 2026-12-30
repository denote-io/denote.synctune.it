// Fetches the inputs the website build reads from Denote: the plugin catalog
// the release download contract, and the latest release. Git follows GitHub's repository-transfer
// redirects, and the first reachable repository wins, so the build works both
// before and after Denote moves from mbianchidev/denote to denote-io/denote.
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const repositories = (process.env.DENOTE_REPOSITORY ?? "denote-io/denote,mbianchidev/denote")
  .split(",").map((value) => value.trim()).filter(Boolean);
const ref = process.env.DENOTE_REF ?? "main";
const destination = resolve(process.env.DENOTE_SOURCE ?? ".denote");
const files = ["plugins/catalog.json", "release-assets.json"];
const failures = [];

for (const repository of repositories) {
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository)) {
    throw new Error(`Invalid Denote repository: ${repository}`);
  }
  const checkout = mkdtempSync(join(tmpdir(), "denote-website-source-"));
  try {
    const git = (...args) => execFileSync("git", args, {
      cwd: checkout,
      env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 120_000,
    });
    git("clone", "--quiet", "--depth", "1", "--branch", ref, "--filter=blob:none", "--no-checkout",
      `https://github.com/${repository}.git`, ".");
    git("checkout", "--quiet", "HEAD", "--", ...files);
    const release = await fetchLatestRelease(repository);
    const commit = git("rev-parse", "HEAD").toString().trim();
    rmSync(destination, { recursive: true, force: true });
    for (const path of files) {
      JSON.parse(readFileSync(join(checkout, path), "utf8"));
      mkdirSync(dirname(join(destination, path)), { recursive: true });
      cpSync(join(checkout, path), join(destination, path));
    }
    writeFileSync(join(destination, "latest-release.json"), JSON.stringify(release));
    console.log(`Fetched ${files.join(" and ")} from ${repository}@${commit}, and release ${release.tag_name}.`);
    process.exit(0);
  } catch (error) {
    const detail = error?.stderr?.toString().trim() || (error instanceof Error ? error.message : String(error));
    failures.push(`${repository}: ${detail}`);
  } finally {
    rmSync(checkout, { recursive: true, force: true });
  }
}
console.error(`Unable to fetch the Denote website inputs:\n- ${failures.join("\n- ")}`);
process.exit(1);

/** The fields the website needs to offer downloads when a visitor cannot reach GitHub's API. */
async function fetchLatestRelease(repository) {
  const token = process.env.GITHUB_TOKEN;
  const response = await fetch(`https://api.github.com/repos/${repository}/releases/latest`, {
    headers: {
      Accept: "application/vnd.github+json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) {
    const hint = token ? "" : " Set GITHUB_TOKEN if this address reached GitHub's rate limit.";
    throw new Error(`GitHub answered ${response.status} for the latest release.${hint}`);
  }
  const { tag_name, draft, prerelease, html_url, assets } = await response.json();
  return {
    tag_name, draft, prerelease, html_url,
    assets: assets.map(({ name, browser_download_url }) => ({ name, browser_download_url })),
  };
}
