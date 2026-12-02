import type { SaleRecordingMode } from "./transaction";

export interface AppSettings {
  cashierMode: SaleRecordingMode;
  updatedAt?: string;
  updatedBy?: string;
}

export interface UpdateSettingsInput {
  cashierMode: SaleRecordingMode;
}

export interface UpdateSettingsResult {
  ok: boolean;
  settings?: AppSettings;
  error?: string;
  offlineQueued?: boolean;
}
