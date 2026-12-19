import { writeFile } from "node:fs/promises";
import { exec } from "tinyexec";
import { expect, it } from "vitest";
import { gitdir } from "../test-utils.ts";
import { getSourceLinks } from "./source-links.ts";

it("links the first added line on the head side and skips deletion-only edits", async () => {
  await using repo = await gitdir({
    ".changeset/demo.md": "---\n---\nold\n",
    ".changeset/drop.md": "---\n---\nremove\n",
  });
  const cwd = repo.path;
  const options = { nodeOptions: { cwd }, throwOnError: true };
  await writeFile(cwd + "/.changeset/demo.md", "---\n---\nnew\n");
  await writeFile(cwd + "/.changeset/drop.md", "---\n---\n");
  await exec("git", ["commit", "-am", "edit"], options);
  const sha = (await exec("git", ["rev-parse", "HEAD"], options)).stdout.trim();
  const url = "https://github.com/user/repo";
  const ids = [{ id: "demo" }, { id: "drop" }, { id: "../demo" }];
  expect(await getSourceLinks(cwd, "HEAD^", url, sha, ids)).toBe(
    "\n\nChanged changeset lines: [demo](" +
      url +
      "/blob/" +
      sha +
      "/.changeset/demo.md#L3)",
  );
  expect(await getSourceLinks(cwd, "absent", url, sha, ids)).toBe("");
});
