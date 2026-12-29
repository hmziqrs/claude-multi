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
});
