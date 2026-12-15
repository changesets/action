import { readPreState } from "@changesets/pre";
import { readChangesets } from "@changesets/read";
import type { PreState, NewChangeset } from "@changesets/types";

export type ChangesetState = {
  preState: PreState | undefined;
  changesets: NewChangeset[];
};

export async function readChangesetState(
  cwd: string = process.cwd(),
): Promise<ChangesetState> {
  const preState = await readPreState(cwd);
  const changesets = await readChangesets(cwd);

  if (preState != null && preState.mode === "pre") {
    return {
      preState,
      changesets: changesets.filter(
        (changeset) => !changeset.id.startsWith("pre/"),
      ),
    };
  }

  return {
    preState: undefined,
    changesets,
  };
}
