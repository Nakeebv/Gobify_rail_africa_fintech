/**
 * Public surface of the Blockradar adapter.
 *
 * Application code imports from here, never from the transport client.
 */
export { getProvider, resetProvider, describeProviderError, ProviderUnavailableError } from "./adapter";
export type { BlockradarProvider, ProviderResult } from "./adapter";
export {
  CAPABILITIES,
  capabilityReport,
  capabilityStatus,
  isCapabilityReady,
  readProviderConfig,
} from "./capabilities";
export type { Capability, CapabilityId, CapabilityReport, CapabilityStatus, ProviderConfig } from "./capabilities";
export * from "./types";
