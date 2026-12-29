export type OutputWriter = (text: string) => void;

export interface OutputWriters {
  out: OutputWriter;
  err: OutputWriter;
}

const processWriters: OutputWriters = {
  out: (text) => void process.stdout.write(text),
  err: (text) => void process.stderr.write(text),
};

let writers = processWriters;

export function redirectOutput(next: OutputWriters): () => void {
  writers = next;
  return () => {
    writers = processWriters;
  };
}

export function print(message = ""): void {
  writers.out(`${message}\n`);
}

export function printError(message = ""): void {
  writers.err(`${message}\n`);
}
