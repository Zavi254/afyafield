export interface ValidationIssue {
  path: readonly PropertyKey[];
  message: string;
  code?: string;
}

export class ValidationError extends Error {
  readonly issues: readonly ValidationIssue[];

  constructor(issues: readonly ValidationIssue[]) {
    super(`Invalid input: ${issues.map((i) => `${i.path.map(String).join('.')}: ${i.message}`).join('; ')}`);
    this.name = 'ValidationError';
    this.issues = issues;
  }
}

export class OwnershipError extends Error {
  constructor(what: string) {
    super(`${what} not found for the acting CHW`);
    this.name = 'OwnershipError';
  }
}
