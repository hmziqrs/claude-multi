import { useState, useEffect, useCallback, useRef } from "react";
import {
  loadConfig,
  addInstance as addInstanceToConfig,
  updateInstanceSyncMode,
  syncProviderTemplateForInstance,
  type Instance,
  type Config,
} from "@/config";
import { createWrapper } from "@/wrapper";
import { getMigrationStatus, needsInstanceMigration } from "@/migration";
import type { SyncMode } from "@/constants";

const EMPTY_INSTANCES: Instance[] = [];

function useLoadedConfig() {
  const [config, setConfig] = useState<Config | null>(null);
  const [loading, setLoading] = useState(true);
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
      if (mountedRef.current) setConfig(cfg);
    } catch {
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { config, loading, reload };
}

export function useConfig() {
  const { config, loading, reload } = useLoadedConfig();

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

  return {
    config,
    instances: config?.instances ?? EMPTY_INSTANCES,
    loading,
    reload,
    addInstance,
    toggleSyncMode,
    syncTemplateEnv,
    regenerateWrapper,
    migrationStatus: config ? getMigrationStatus(config) : null,
    instanceMigrationsPending: config ? needsInstanceMigration(config) : false,
  };
}
