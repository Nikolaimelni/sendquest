type Level = "info" | "warn" | "error";

export function log(level: Level, msg: string, fields: Record<string, unknown> = {}) {
  const line = JSON.stringify({ level, msg, ...fields });
  // biome-ignore lint/suspicious/noConsole: the console is the Workers log transport.
  if (level === "error") console.error(line);
  // biome-ignore lint/suspicious/noConsole: the console is the Workers log transport.
  else console.log(line);
}
