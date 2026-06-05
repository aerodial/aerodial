export interface HeaderField {
  id: number;
  key: string;
  value: string;
}

export interface CallRecord {
  id: string;
  target: string;
  date: string;
  duration: string;
  status: "Completed" | "Missed" | "Failed";
  direction: "Outbound" | "Inbound";
  transport?: string;
  traceId?: string;
  headers?: Record<string, string>;
  timestamp?: number;
}

export interface LogMessage {
  time: string;
  message: string;
}
