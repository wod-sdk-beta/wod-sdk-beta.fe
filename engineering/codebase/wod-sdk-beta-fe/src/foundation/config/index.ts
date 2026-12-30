// Typed, fail-fast reading of application configuration.

export {
  type ConfigField,
  type ConfigJsonDecoder,
  type ConfigFieldOptions,
  type AnyConfigField,
  type ListFieldOptions,
  str,
  num,
  bool,
  oneOf,
  url,
  port,
  json,
  list,
} from './ConfigField';

export {
  type ConfigEnv,
  type ConfigSource,
  DefaultRuntimeConfigKey,
  importMetaEnvSource,
  windowConfigSource,
  staticSource,
  defaultSources,
  resolveRaw,
} from './ConfigSource';

export {
  type ConfigSchema,
  type InferConfig,
  type DefineConfigOptions,
  type ConfigIssue,
  ConfigError,
  defineConfig,
} from './DefineConfig';

export { ConfigIssueReason } from './ConfigIssueReason';

export { Environment, IsDevelopment, IsProduction } from './Environment';
