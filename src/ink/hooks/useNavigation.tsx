import { useInput, useApp } from "ink";

export interface UseNavigationOptions {
  isActive?: boolean;
  allowQuit?: boolean;
}

export function useNavigation(onBack: () => void, options?: UseNavigationOptions) {
  const { exit } = useApp();
  const isActive = options?.isActive ?? true;
  const allowQuit = options?.allowQuit ?? true;

  useInput(
    (input, key) => {
      if (key.escape) {
        onBack();
      } else if (allowQuit && input === "q") {
        exit();
      }
    },
    { isActive },
  );
}
