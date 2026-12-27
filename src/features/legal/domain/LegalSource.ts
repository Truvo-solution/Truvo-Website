export interface LegalSource {
  /** Raw published rows, or null when they cannot be read. */
  listPages(): Promise<unknown>;
}
