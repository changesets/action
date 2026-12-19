import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { patchCoordinates } from "@mattbusel/throng-review/coordinates";

const git = promisify(execFile);

export async function getSourceLinks(
  cwd: string,
  baseRef: string,
  repoUrl: string,
  sha: string,
  changesets: readonly { id: string }[],
) {
  // Keep the comment and the number of local diffs bounded on large PRs.
  const links = await Promise.all(
    changesets.slice(0, 5).map(async ({ id }) => {
      if (!/^[a-zA-Z0-9_-]+$/.test(id)) return;
      const file = ".changeset/" + id + ".md";
      try {
        const { stdout } = await git(
          "git",
          [
            "diff",
            "--no-ext-diff",
            "--no-textconv",
            "--no-color",
            "--no-renames",
            "-U0",
            baseRef + "..." + sha,
            "--",
            file,
          ],
          { cwd, maxBuffer: 256 * 1024 },
        );
        for (const row of patchCoordinates(stdout)) {
          if (row.type === "added") {
            return `[${id}](${repoUrl}/blob/${sha}/${file}#L${row.newLine})`;
          }
        }
      } catch {
        // A missing revision or oversized patch must not prevent a status update.
      }
    }),
  );
  const found = links.filter(Boolean);
  return found.length ? "\n\nChanged changeset lines: " + found.join(", ") : "";
}
