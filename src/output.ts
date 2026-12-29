export type OutputWriter = (text: string) => void;

export interface OutputWriters {
  out: OutputWriter;
  err: OutputWriter;
}

const processWriters: OutputWriters = {
  out: (text) => void process.stdout.write(text),
  err: (text) => void process.stderr.write(text),
};

const redirects: OutputWriters[] = [];

function activeWriters(): OutputWriters {
  return redirects.at(-1) ?? processWriters;
}

export function redirectOutput(next: OutputWriters): () => void {
  redirects.push(next);
  return () => {
    const index = redirects.lastIndexOf(next);
    if (index !== -1) redirects.splice(index, 1);
  };
}

export function print(message = ""): void {
  activeWriters().out(`${message}\n`);
}

export function printError(message = ""): void {
  activeWriters().err(`${message}\n`);
}
