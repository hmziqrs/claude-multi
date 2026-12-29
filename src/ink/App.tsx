import React, { useState, useRef, useEffect } from "react";
import { Box, Text, useApp, useInput } from "ink";
import { getClaudeMultiVersion } from "@/version";
import { Select, Spinner } from "@inkjs/ui";
import { Header } from "@/ink/components/Header";
import { Footer } from "@/ink/components/Footer";
import { StatusBar } from "@/ink/components/StatusBar";
import { WarningBanner } from "@/ink/components/WarningBanner";
import { useConfig } from "@/ink/hooks/useConfig";
import { useHealthCheck } from "@/ink/hooks/useHealthCheck";
import { useFadeIn, useTypewriter } from "@/ink/hooks/useAnimations";
import { useNavigation } from "@/ink/hooks/useNavigation";
import { fixWrapperVersions } from "@/health";
import { needsInstanceMigration, runInstanceMigrations } from "@/migration";
import { loadConfig, saveConfigAtomic } from "@/config";
import { AddInstance } from "@/ink/screens/AddInstance";
import { ListInstances } from "@/ink/screens/ListInstances";
import { ShowInstanceInfo } from "@/ink/screens/ShowInstanceInfo";
import { RemoveInstance } from "@/ink/screens/RemoveInstance";
import { ToggleAutoSync } from "@/ink/screens/ToggleAutoSync";
import { ManagePlugins } from "@/ink/screens/ManagePlugins";
import { FixSymlinks } from "@/ink/screens/FixSymlinks";
import { ManageMcp } from "@/ink/screens/ManageMcp";
import { HealthScreen } from "@/ink/screens/HealthScreen";
import { UpdateScreen } from "@/ink/screens/UpdateScreen";

type Screen =
  | "menu"
  | "add"
  | "list"
  | "info"
  | "remove"
  | "autosync"
  | "resync"
  | "plugins"
  | "mcp"
  | "health"
  | "update"
  | "doctor-result"
  | "goodbye";

const GoodbyeScreen: React.FC = () => {
  const msg = useTypewriter("👋 Goodbye!", 40);
  return (
    <Box paddingX={2} paddingY={1}>
      <Text dimColor>{msg}</Text>
    </Box>
  );
};

const DoctorResultScreen: React.FC<{
  fixedCount: number;
  migratedCount: number;
  onBack: () => void;
}> = ({ fixedCount, migratedCount, onBack }) => {
  useNavigation(onBack);
  return (
    <Box flexDirection="column" width="100" paddingX={2} paddingY={1}>
      <Header title="Doctor Fix" />
      {fixedCount > 0 || migratedCount > 0 ? (
        <>
          {fixedCount > 0 && (
            <>
              <StatusBar
                message={`Fixed ${fixedCount} wrapper(s) to use global Claude binary`}
                type="success"
              />
              <Box marginTop={1}>
                <Text dimColor>All instances now use the globally installed Claude binary.</Text>
              </Box>
            </>
          )}
          {migratedCount > 0 && (
            <Box marginTop={fixedCount > 0 ? 1 : 0}>
              <StatusBar
                message={`Migrated ${migratedCount} instance(s) to v${getClaudeMultiVersion()}`}
                type="success"
              />
            </Box>
          )}
        </>
      ) : (
        <StatusBar message="All wrappers already use the correct Claude version" type="info" />
      )}
      <Box marginTop={1}>
        <Text dimColor>ESC to go back</Text>
      </Box>
    </Box>
  );
};

const InstanceLine: React.FC<{ instances: { name: string }[] }> = ({ instances }) => {
  const visible = useFadeIn(100);
  if (!visible || instances.length === 0) return null;
  return (
    <Box marginBottom={1}>
      <Text dimColor>
        {instances.length} instance(s): {instances.map((i) => i.name).join(", ")}
      </Text>
    </Box>
  );
};

export const App: React.FC = () => {
  const { exit } = useApp();
  const { config, instances, loading, migrationStatus, instanceMigrationsPending, reload } =
    useConfig();
  const { issues, dismiss, dismissAll, retry } = useHealthCheck(
    instances,
    migrationStatus,
    instanceMigrationsPending,
    !loading && config !== null,
  );
  const [screen, setScreen] = useState<Screen>("menu");
  const [menuKey, setMenuKey] = useState(0);
  const [doctorResult, setDoctorResult] = useState({
    fixedCount: 0,
    migratedCount: 0,
  });
  const [doctorRunning, setDoctorRunning] = useState(false);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current) {
        clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  const scheduleExit = () => {
    setScreen("goodbye");
    if (exitTimerRef.current) {
      clearTimeout(exitTimerRef.current);
    }
    exitTimerRef.current = setTimeout(() => exit(), 300);
  };

  const goToHealth = () => {
    setScreen("health");
  };

  useInput((input, key) => {
    if (screen !== "menu") return;
    if (input === "q" || key.escape) {
      scheduleExit();
    } else if (input === "!" && issues.length > 0) {
      goToHealth();
    }
  });

  if (loading) {
    return (
      <Box paddingX={2} paddingY={1}>
        <Spinner label="Loading..." />
      </Box>
    );
  }

  const goToMenu = () => {
    setScreen("menu");
    setMenuKey((k) => k + 1);
    void reload();
  };

  const handleDoctorFix = async () => {
    if (doctorRunning) return;
    setDoctorRunning(true);
    try {
      const fixed = fixWrapperVersions(instances);

      let migrated = 0;
      try {
        const fullConfig = await loadConfig();
        if (needsInstanceMigration(fullConfig)) {
          const before = fullConfig.instanceMigrationVersion;
          const migratedConfig = await runInstanceMigrations(fullConfig);
          if (migratedConfig.instanceMigrationVersion !== before) {
            await saveConfigAtomic(migratedConfig);
            migrated = fullConfig.instances.length;
          }
        }
      } catch {}

      setDoctorResult({ fixedCount: fixed.length, migratedCount: migrated });
      await reload();
      setScreen("doctor-result");
    } finally {
      setDoctorRunning(false);
    }
  };

  if (screen === "goodbye") {
    return <GoodbyeScreen />;
  }

  if (screen === "health") {
    return (
      <HealthScreen
        issues={issues}
        onDismiss={dismiss}
        onDismissAll={dismissAll}
        onRetry={retry}
        onFix={handleDoctorFix}
        onBack={goToMenu}
      />
    );
  }

  if (screen === "doctor-result") {
    return (
      <DoctorResultScreen
        fixedCount={doctorResult.fixedCount}
        migratedCount={doctorResult.migratedCount}
        onBack={goToMenu}
      />
    );
  }

  if (screen !== "menu") {
    const ScreenComponent = SCREEN_MAP[screen];
    if (ScreenComponent) {
      return <ScreenComponent onBack={goToMenu} />;
    }
    return null;
  }

  const errorCount = issues.filter((i) => i.severity === "error").length;
  const warningCount = issues.filter((i) => i.severity === "warning").length;
  const versionIssues = issues.filter((i) => i.category === "version");
  const hasVersionIssues = versionIssues.length > 0;

  const menuOptions = [
    { label: "➕ Add new instance", value: "add" },
    { label: "📋 List all instances", value: "list" },
    ...(instances.length > 0
      ? [
          { label: "ℹ️  Instance details", value: "info" },
          { label: "🔌 Manage plugins", value: "plugins" },
          { label: "🔄 Sync mode", value: "autosync" },
          { label: "🔗 Re-sync symlinks", value: "resync" },
          { label: "🗑️  Remove instance", value: "remove" },
          { label: "⚙️  MCP servers", value: "mcp" },
        ]
      : []),
    { label: "🩺 Doctor check", value: "doctor-check" },
    ...(hasVersionIssues
      ? [{ label: "🔧 Fix wrappers (3rd-party API)", value: "doctor-fix" }]
      : []),
    ...(instanceMigrationsPending
      ? [{ label: "⬆️  Run instance migrations", value: "doctor-migrate" }]
      : []),
    { label: "📦 Check for updates", value: "update" },
    { label: "🚪 Exit", value: "exit" },
  ];

  return (
    <Box flexDirection="column" width="100" paddingX={2} paddingY={1}>
      <Header title="🤖 Claude Multi" subtitle="Interactive Mode" />

      <WarningBanner
        issueCount={issues.length}
        errorCount={errorCount}
        warningCount={warningCount}
        hasVersionIssues={hasVersionIssues}
      />

      <InstanceLine instances={instances} />

      <Select
        key={menuKey}
        options={menuOptions}
        visibleOptionCount={menuOptions.length}
        onChange={(value) => {
          if (value === "exit") {
            scheduleExit();
          } else if (value === "doctor-check") {
            setScreen("health");
          } else if (value === "doctor-fix" || value === "doctor-migrate") {
            void handleDoctorFix().catch(() => {});
          } else {
            setScreen(value as Screen);
          }
        }}
      />

      <Footer showHealthHint={issues.length > 0} />
    </Box>
  );
};

const SCREEN_MAP: Record<string, React.FC<{ onBack: () => void }>> = {
  add: AddInstance,
  list: ListInstances,
  info: ShowInstanceInfo,
  remove: RemoveInstance,
  autosync: ToggleAutoSync,
  resync: FixSymlinks,
  plugins: ManagePlugins,
  mcp: ManageMcp,
  update: UpdateScreen,
};
