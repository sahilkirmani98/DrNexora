// @drnexora/shared — shared constants and utilities
// Kept minimal; types live in each app to avoid circular dependencies.

export const APP_NAME = 'DrNexora' as const;
export const API_VERSION = 'v1' as const;

export type DeepPartial<T> = T extends object
  ? { [P in keyof T]?: DeepPartial<T[P]> }
  : T;
