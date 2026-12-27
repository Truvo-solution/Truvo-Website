export interface FaqSource {
  /** Unvalidated rows from the content system, or null when it is unavailable. */
  listFaqs(): Promise<unknown>;
}
