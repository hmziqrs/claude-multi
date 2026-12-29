import { useEffect, useRef, useState, type FC } from "react";
import { Box, Text, useApp, useInput } from "ink";
import { Spinner } from "@inkjs/ui";
import { ScreenFrame } from "@/ink/components/ScreenFrame";
import { StatusBar } from "@/ink/components/StatusBar";
import { useConfig } from "@/ink/hooks/useConfig";
import { useDoctorFix } from "@/ink/hooks/useDoctorFix";
import { useHealthCheck } from "@/ink/hooks/useHealthCheck";
import { useInkOutput } from "@/ink/hooks/useInkOutput";
import type { FeatureScreen, MenuChoice, Screen } from "@/ink/menu";
import { AddInstance } from "@/ink/screens/AddInstance";
import { DoctorResult } from "@/ink/screens/DoctorResult";
import { FixSymlinks } from "@/ink/screens/FixSymlinks";
import { Goodbye } from "@/ink/screens/Goodbye";
import { HealthScreen } from "@/ink/screens/HealthScreen";
import { ListInstances } from "@/ink/screens/ListInstances";
import { MainMenu } from "@/ink/screens/MainMenu";
import { ManageMcp } from "@/ink/screens/ManageMcp";
import { ManagePlugins } from "@/ink/screens/ManagePlugins";
import { RemoveInstance } from "@/ink/screens/RemoveInstance";
import { ShowInstanceInfo } from "@/ink/screens/ShowInstanceInfo";
import { ToggleAutoSync } from "@/ink/screens/ToggleAutoSync";
import { UpdateScreen } from "@/ink/screens/UpdateScreen";

const FEATURE_SCREENS: Record<FeatureScreen, FC<{ onBack: () => void }>> = {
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

const GOODBYE_MS = 300;

function useDelayedExit(onStart: () => void): () => void {
  const { exit } = useApp();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancel = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  };

  useEffect(() => cancel, []);

  return () => {
    onStart();
    cancel();
    timerRef.current = setTimeout(() => exit(), GOODBYE_MS);
  };
}

export const App: FC = () => {
  useInkOutput();
  const { config, instances, loading, loadError, migrationStatus, instanceMigrationsPending, reload } = useConfig();
  const { issues, dismiss, dismissAll, retry } = useHealthCheck(
    instances,
    migrationStatus,
    instanceMigrationsPending,
    !loading && config !== null,
  );
  const [screen, setScreen] = useState<Screen>("menu");
  const doctor = useDoctorFix(instances, reload, () => setScreen("doctor-result"));
  const scheduleExit = useDelayedExit(() => setScreen("goodbye"));

  useInput((input, key) => {
    if (screen !== "menu" && !loadError) return;
    if (input === "q" || key.escape) {
      scheduleExit();
    } else if (input === "!" && issues.length > 0) {
      setScreen("health");
    }
  });

  const goToMenu = () => {
    setScreen("menu");
    void reload();
  };

  const handleChoice = (choice: MenuChoice) => {
    if (choice === "exit") scheduleExit();
    else if (choice === "doctor-check") setScreen("health");
    else if (choice === "doctor-fix" || choice === "doctor-migrate") doctor.run();
    else setScreen(choice);
  };

  if (loading) {
    return (
      <Box paddingX={2} paddingY={1}>
        <Spinner label="Loading..." />
      </Box>
    );
  }

  if (screen === "goodbye") return <Goodbye />;

  if (loadError) {
    return (
      <ScreenFrame title="Could not load the instance registry">
        <StatusBar message={loadError} type="error" />
        <Text dimColor>q to quit</Text>
      </ScreenFrame>
    );
  }

  if (screen === "health") {
    const healthActions = { onDismiss: dismiss, onDismissAll: dismissAll, onRetry: retry, onFix: doctor.run };
    return <HealthScreen issues={issues} onBack={goToMenu} {...healthActions} />;
  }

  if (screen === "doctor-result") return <DoctorResult {...doctor.outcome} onBack={goToMenu} />;

  if (screen === "menu") {
    const menuProps = { instances, issues, instanceMigrationsPending, onChoose: handleChoice };
    return <MainMenu {...menuProps} />;
  }

  const FeatureView = FEATURE_SCREENS[screen];
  return <FeatureView onBack={goToMenu} />;
};
