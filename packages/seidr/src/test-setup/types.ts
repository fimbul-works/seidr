/**
 * Interface for the test environment state.
 */
export interface TestEnvironmentState {
  /**
   * The SSR mode of the test environment.
   */
  seidrSSR?: string;
  /**
   * The window object of the test environment.
   */
  window: any;
}
