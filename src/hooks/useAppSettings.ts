"use client";

import { useCallback, useEffect, useState } from "react";
import { useLiveSync } from "@/hooks/useLiveSync";
import { readSettingsCache } from "@/lib/offline-sync";
import { dataProvider } from "@/services";
import type {
  AppSettings,
  SaleRecordingMode,
  UpdateSettingsResult,
} from "@/types";

const DEFAULT_SETTINGS: AppSettings = {
  cashierMode: "closing_stock",
};

/**
 * Hook pengaturan global aplikasi (mode kasir per hari vs per transaksi)
 * dengan hidrasi cache instan dan sinkronisasi lintas perangkat.
 */
export function useAppSettings() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const next = await dataProvider.settings.get();
      setSettings(next);
      setError(null);
    } catch {
      setError("Gagal memuat pengaturan global.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const cached = readSettingsCache();
    if (cached) {
      setSettings(cached);
      setIsLoading(false);
    }
    void refresh();
  }, [refresh]);

  useLiveSync({
    scope: "all",
    onSync: refresh,
  });

  const updateCashierMode = useCallback(
    async (cashierMode: SaleRecordingMode): Promise<UpdateSettingsResult> => {
      setIsSaving(true);
      setError(null);
      try {
        const result = await dataProvider.settings.update({ cashierMode });
        if (result.ok && result.settings) {
          setSettings(result.settings);
        } else if (!result.ok) {
          setError(result.error ?? "Gagal menyimpan mode kasir global.");
        }
        return result;
      } catch {
        const fallbackError = "Gagal menyimpan mode kasir global.";
        setError(fallbackError);
        return { ok: false, error: fallbackError };
      } finally {
        setIsSaving(false);
      }
    },
    []
  );

  return {
    settings,
    cashierMode: settings.cashierMode,
    isLoading,
    isSaving,
    error,
    updateCashierMode,
    refresh,
  };
}
