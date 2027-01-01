/**
 * Object Name : memoryRepository.ts
 * Description : The saved game where the browser has no database
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * Follows the same rules as the IndexedDB repository, so that results, folds and
 * bosses work, but lasts only until the game is closed.
 */
import {
  applyAggregateMutation,
  type AggregateMutation,
  type AggregateMutationResult,
  type PersistedAggregateV2,
} from "./gameRepository";
import type { GameRepositoryWriter } from "./gamePersistenceCoordinator";

export class MemoryGameRepository implements GameRepositoryWriter {
  constructor(private state: PersistedAggregateV2) {}

  async commit(mutation: AggregateMutation): Promise<AggregateMutationResult> {
    const result = applyAggregateMutation(this.state, mutation);
    if (result.ok) this.state = result.state;
    return result;
  }
}
