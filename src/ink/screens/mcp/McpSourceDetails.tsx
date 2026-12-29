import { findMcpProblem } from "@/config";
import type { FC } from "react";
import { Box, Text } from "ink";
import { StatusBar } from "@/ink/components/StatusBar";
import { TreeRow } from "@/ink/components/TreeRow";
import { useFadeIn, useStaggeredReveal } from "@/ink/hooks/useAnimations";
import { McpAction } from "@/constants";
import type { McpSource } from "./sources";

const McpSourceEntry: FC<{ source: McpSource; verify: boolean }> = ({ source, verify }) => {
  const { name, config, pluginName } = source;
  return (
    <Box marginLeft={2} flexDirection="column">
      <Box gap={1}>
        <Text bold color="cyan">
          {name}
        </Text>
        <Text dimColor>[{source.source === "plugin" ? pluginName : "custom"}]</Text>
        {verify && (findMcpProblem(config) ? <Text color="yellow">⚠</Text> : <Text color="green">✓</Text>)}
      </Box>
      <Box marginLeft={2} flexDirection="column">
        <TreeRow label="Type:">
          <Text>{config.type}</Text>
        </TreeRow>
        {config.command && (
          <TreeRow label="Command:">
            <Text>
              {config.command}
              {config.args?.length ? ` ${config.args.join(" ")}` : ""}
            </Text>
          </TreeRow>
        )}
        {config.url && (
          <TreeRow label="URL:" last>
            <Text>{config.url}</Text>
          </TreeRow>
        )}
      </Box>
    </Box>
  );
};

export const McpSourceDetails: FC<{ sources: McpSource[]; action: string | null }> = ({ sources, action }) => {
  const visibleCount = useStaggeredReveal(sources.length, 80);
  const showStatus = useFadeIn(50);
  const verify = action === McpAction.Verify;

  if (sources.length === 0) {
    return <Text color="yellow">⚠ No MCP configuration found</Text>;
  }

  return (
    <Box flexDirection="column" gap={0}>
      {verify && showStatus && <StatusBar message={`${sources.length} MCP server(s) found`} type="success" />}
      {sources.slice(0, visibleCount).map((source) => (
        <McpSourceEntry key={source.name} source={source} verify={verify} />
      ))}
    </Box>
  );
};
