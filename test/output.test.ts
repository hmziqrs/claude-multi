import { describe, expect, test } from "bun:test";
import { print, printError, redirectOutput } from "@/output";

describe("output", () => {
  test("sends lines to the redirected writers until restored", () => {
    const out: string[] = [];
    const err: string[] = [];
    const restore = redirectOutput({ out: (text) => out.push(text), err: (text) => err.push(text) });

    print("ready");
    print();
    printError("failed");
    restore();

    expect(out).toEqual(["ready\n", "\n"]);
    expect(err).toEqual(["failed\n"]);
  });

  test("keeps the surviving redirect when an outer one is restored first", () => {
    const outer: string[] = [];
    const inner: string[] = [];
    const restoreOuter = redirectOutput({ out: (text) => outer.push(text), err: (text) => outer.push(text) });
    const restoreInner = redirectOutput({ out: (text) => inner.push(text), err: (text) => inner.push(text) });

    restoreOuter();
    print("still redirected");
    restoreInner();
    restoreOuter();

    expect(outer).toEqual([]);
    expect(inner).toEqual(["still redirected\n"]);
  });
});
