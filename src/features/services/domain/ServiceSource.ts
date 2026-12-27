export interface ServiceSource {
  /** Unvalidated rows from the content system, or null when it is unavailable. */
  listServices(): Promise<unknown>;
}
