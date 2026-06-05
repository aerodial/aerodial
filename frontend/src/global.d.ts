interface SbcEntry {
  label: string;
  domain: string;
}

interface CcaasPresetHeader {
  key: string;
  value: string;
}

interface CcaasPreset {
  id: string;
  label: string;
  headers: CcaasPresetHeader[];
}

interface AeroDialConfig {
  ASTERISK_SERVER_IP: string;
  ASTERISK_WS_PORT: string;
  SIP_PASSWORD: string;
  TELEMETRY_URL: string;
  PSTN_GATEWAY_DOMAIN: string;
  PSTN_TRANSPORT: "tls" | "udp" | string;
  KNOWN_SBCS?: SbcEntry[];
  CCAAS_PRESETS?: CcaasPreset[];
}

declare global {
  interface Window {
    AERODIAL_CONFIG: AeroDialConfig;
  }
}

export {};
