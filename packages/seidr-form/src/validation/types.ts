/** Normalized outcome parsed from form-level validators or schemas. */
export interface ParsedFormOutcome {
  errors: Map<string, string[]>;
  warnings: Map<string, string[]>;
  rootError: string | undefined;
  hasCoercedOutput: boolean;
  output: unknown;
}

/** Normalized outcome parsed from a field-level validator or warning check. */
export interface ParsedFieldOutcome {
  errors: string[];
  warnings: string[];
}
