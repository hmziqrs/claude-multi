import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  loadConfig,
  addInstance as addInstanceToConfig,
  updateInstanceSyncMode,
  syncProviderTemplateForInstance,
  type Instance,
  type Config,
} from "@/config";
import { toMessage } from "@/errors";
import { createWrapper } from "@/wrapper";
import { getMigrationStatus, needsInstanceMigration } from "@/migration";
import type { SyncMode } from "@/constants";

const EMPTY_INSTANCES: Instance[] = [];

function useLoadedConfig() {
  const [config, setConfig] = useState<Config | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const cfg = await loadConfig();
      if (!mountedRef.current) return;
      setConfig(cfg);
      setLoadError(null);
    } catch (err: unknown) {
      if (mountedRef.current) setLoadError(toMessage(err));
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { config, loading, loadError, reload };
}

export function useConfig() {
  const { config, loading, loadError, reload } = useLoadedConfig();

  const addInstance = useCallback(
    async (instance: Instance) => {
      await addInstanceToConfig(instance);
      await reload();
    },
    [reload],
  );

  const toggleSyncMode = useCallback(
    async (name: string, newMode: SyncMode) => {
      await updateInstanceSyncMode(name, newMode);
      await reload();
    },
    [reload],
  );

  const syncTemplateEnv = useCallback(
    async (instance: Instance) => {
      await syncProviderTemplateForInstance(instance);
      await reload();
    },
    [reload],
  );

  const regenerateWrapper = useCallback(
    async (instance: Instance) => {
      await createWrapper({
        name: instance.name,
        configDir: instance.configDir,
        binaryPath: instance.binaryPath,
      });
      await reload();
    },
    [reload],
  );

  const instanceMigrationsPending = useMemo(() => (config ? needsInstanceMigration(config) : false), [config]);

  return {
    config,
    instances: config?.instances ?? EMPTY_INSTANCES,
    loading,
    loadError,
    reload,
    addInstance,
    toggleSyncMode,
    syncTemplateEnv,
    regenerateWrapper,
    migrationStatus: config ? getMigrationStatus(config) : null,
    instanceMigrationsPending,
  };
}
