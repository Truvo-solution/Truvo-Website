export interface FestiveSource {
  /** Unvalidated rows from the content system, or null when it is unavailable. */
  listThemes(): Promise<unknown>;
}
