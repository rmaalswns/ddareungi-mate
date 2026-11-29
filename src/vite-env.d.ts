/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_AWS_API_BASE_URL?: string
  readonly VITE_SEOUL_BIKE_API_KEY?: string
  readonly VITE_WEATHER_API_KEY?: string
  readonly VITE_MAP_API_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
