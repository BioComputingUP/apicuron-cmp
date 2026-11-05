/*
 * Public API Surface of apicuron-consent
 */

export * from './lib/apicuron-consent.module';
export * from './lib/apicuron-consent.component';
export * from './lib/components/orcid-consent-gather/orcid-consent-gather.component';
export * from './lib/components/orcid-input/orcid-input.component';
export * from './lib/components/checkbox-consent-state/checkbox-consent-state.component';
export {
  type ConfigInput,
  type ComponentConf,
  ConfigService,
  CMP_DEFAULT_API_URL
} from './lib/services/config.service';
export {
  ConsentClientService,
  type ClauseDto,
  type ClauseResponseDto,
  type UserDecidedOnClauseDto
} from './lib/services/consent-client.service';
export {
  OrcidAuthService,
  type OrcidUser,
  type OrcidOauthConfig
} from './lib/services/orcid-auth.service';
export { ApicuronConsentService } from './lib/apicuron-consent.service';
export { ApiCompatService, type ApiVersionDto } from './lib/services/api-compat.service';
export { API_COMPAT } from './lib/version';
export { satisfies as satisfiesSemverRange } from './lib/util/semver';
