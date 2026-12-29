import { describe, expect, it } from "bun:test";
import { CopyOption } from "@/constants";
import { claudeUpdateMessage } from "@/ink/screens/update/useUpdateCheck";
import { initialState, reducer, validateName } from "@/ink/screens/add-instance/state";
import { Step, getNextStep, getPrevStep, getVisibleStepCount, stepNumber } from "@/ink/screens/add-instance/steps";

const plain = { useProvider: false, selectedProvider: null, copyOption: CopyOption.None };

describe("add-instance steps", () => {
  it("skips provider, plugin and sync steps that do not apply", () => {
    expect(getVisibleStepCount(plain)).toBe(4);
    expect(getNextStep(Step.ProviderSelect, plain)).toBe(Step.PathsConfirm);
    expect(getPrevStep(Step.Name, plain)).toBeNull();
    expect(stepNumber(Step.CopyOptions, plain)).toBe(4);
    expect(stepNumber(Step.Done, plain)).toBe(4);
  });

  it("adds the region and key steps for a regional provider", () => {
    const regional = { useProvider: true, selectedProvider: "mimo-token", copyOption: CopyOption.SelectPlugins };

    expect(getNextStep(Step.ProviderSelect, regional)).toBe(Step.ProviderRegion);
    expect(getNextStep(Step.CopyOptions, regional)).toBe(Step.SelectPlugins);
    expect(getVisibleStepCount(regional)).toBe(8);
  });
});

describe("add-instance reducer", () => {
  it("clears the error when the step changes", () => {
    const failed = reducer(initialState(), { type: "SET_ERROR", error: "nope" });

    expect(failed.error).toBe("nope");
    expect(reducer(failed, { type: "SET_STEP", step: Step.CopyOptions }).error).toBe("");
  });

  it("drops a chosen region when the next provider has none", () => {
    const chosen = reducer(initialState("work"), { type: "PATCH", values: { selectedRegion: "sgp" } });
    const regional = reducer(chosen, { type: "SELECT_PROVIDER", provider: "mimo-token" });

    expect(regional.selectedRegion).toBe("sgp");
    expect(reducer(regional, { type: "SELECT_PROVIDER", provider: null })).toMatchObject({
      selectedRegion: null,
      useProvider: false,
    });
  });

  it("starts at the provider step only when a name is given", () => {
    expect(initialState("work").step).toBe(Step.ProviderSelect);
    expect(initialState("").step).toBe(Step.Name);
  });

  it("rejects blank, unsafe and taken names", () => {
    const existing = [{ name: "work" }];

    expect(validateName("  ", existing)).toBe("Name is required");
    expect(validateName("a b", existing)).toBe("Only letters, numbers, hyphens, underscores allowed");
    expect(validateName("work", existing)).toBe("Instance 'work' already exists");
    expect(validateName("home", existing)).toBeNull();
  });
});

describe("claude update message", () => {
  it("reports a version change, no change, or an unknown version", () => {
    expect(claudeUpdateMessage("1.0.0", "1.1.0")).toBe("Claude Code updated to v1.1.0");
    expect(claudeUpdateMessage(null, "1.1.0")).toBe("Claude Code is up to date");
    expect(claudeUpdateMessage("1.0.0", null)).toBe("Claude Code update finished");
  });
});
