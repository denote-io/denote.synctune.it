import { detectRecommendedDownload, loadReleaseDownloads } from "./downloads.js";
import "./theme-choice.js";

const RELEASES_URL = "https://github.com/denote-io/denote/releases";

void loadDownloads();

async function loadDownloads() {
  const status = document.querySelector("#download-status");
  try {
    const result = await loadReleaseDownloads();
    for (const [id, download] of Object.entries(result.downloads)) {
      const link = document.querySelector(`[data-download-id="${id}"]`);
      if (!link) continue;
      link.href = download.url;
      link.textContent =
        id.startsWith("linux-") && link.closest(".linux-downloads")
          ? link.textContent
          : `Download ${result.version}`;
    }
    const architecture =
      navigator.userAgentData?.architecture ??
      (navigator.userAgent.includes("ARM") ? "arm" : "");
    const recommended = detectRecommendedDownload(
      navigator.platform,
      navigator.userAgent,
      architecture,
    );
    if (recommended) {
      document
        .querySelector(`[data-download-card="${recommended}"]`)
        ?.setAttribute("data-recommended", "true");
    }
    if (result.saved) {
      status.replaceChildren(`Denote ${result.version}. Check `, releasesLink("GitHub Releases"), " for a newer version.");
    } else {
      status.textContent = `Latest stable release: Denote ${result.version}.`;
    }
  } catch (error) {
    status.setAttribute("role", "alert");
    status.replaceChildren(
      "The expected release packages are unavailable right now. ",
      releasesLink("Open GitHub Releases."),
    );
    console.error("Unable to resolve Denote downloads:", error);
  }
}

function releasesLink(text) {
  return Object.assign(document.createElement("a"), { href: RELEASES_URL, textContent: text });
}
