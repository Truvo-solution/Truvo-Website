export type ContentAccessFailure = 'unauthenticated' | 'forbidden' | 'unavailable';
export class ContentAccessError extends Error {
  constructor(public readonly code: ContentAccessFailure) {
    super('Content administrator access was not granted.');
  }
}
export interface ContentAdministratorVerifier {
  authorize(authorization: string | null): Promise<{ uid: string }>;
}
