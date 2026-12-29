import { useLayoutEffect } from "react";
import { useStderr, useStdout } from "ink";
import { redirectOutput } from "@/output";

export function useInkOutput(): void {
  const { write: writeOut } = useStdout();
  const { write: writeErr } = useStderr();
  useLayoutEffect(() => redirectOutput({ out: writeOut, err: writeErr }), [writeOut, writeErr]);
}
