import type { ValidationTrigger } from "./types.js";

/** Default validation triggers before a field has been validated or submitted. */
export const DEFAULT_VALIDATE_ON: ValidationTrigger[] = ["submit"];

/** Default validation triggers once a field has an error, was validated, or the form was submitted. */
export const DEFAULT_REVALIDATE_ON: ValidationTrigger[] = ["change"];
