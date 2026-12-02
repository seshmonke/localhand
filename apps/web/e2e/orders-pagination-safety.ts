import { readFileSync, statSync } from "node:fs";
import { createConnection } from "node:net";
import { dirname } from "node:path";

const REFUSAL =
  "Pagination safety preflight refused: use the managed pagination-browser.mjs runner";

function isAncestor(supervisor: number) {
  for (let pid = process.ppid; pid > 1;) {
    if (pid === supervisor) return true;
    const status = readFileSync(`/proc/${pid}/status`, "utf8");
    const parent = Number(/^PPid:\s+([0-9]+)$/m.exec(status)?.[1]);
    if (!Number.isInteger(parent) || parent === pid) return false;
    pid = parent;
  }
  return false;
}

/** Before HTTP, prove our own runner is a live ancestor and owns the target.
 * The only I/O during attestation is local filesystem/Unix-socket IPC. */
export async function requirePaginationStand(baseURL: string | undefined): Promise<string> {
  const path = process.env.PAGINATION_CONTROL_SOCKET ?? "";
  const token = process.env.PAGINATION_CONTROL_TOKEN ?? "";
  const owner = /^\/proc\/([1-9]\d*)\/cwd\/node_modules\/\.s52-[A-Za-z0-9]{6}\/control$/.exec(path);
  if (!owner || !/^[a-f0-9]{64}$/.test(token) || !baseURL) throw new Error(REFUSAL);
  try {
    if (!isAncestor(Number(owner[1]))) throw new Error("not a child of the supervisor");
    const directory = statSync(dirname(path));
    const socket = statSync(path);
    if (
      directory.uid !== process.getuid?.() ||
      (directory.mode & 0o777) !== 0o700 ||
      socket.uid !== directory.uid ||
      !socket.isSocket()
    ) {
      throw new Error("control socket is not private");
    }
    const response = await new Promise<string>((resolve, reject) => {
      const connection = createConnection({ path });
      let data = "";
      connection.setEncoding("utf8");
      connection.setTimeout(2_000, () => connection.destroy(new Error("attestation timed out")));
      connection.on("connect", () => connection.write(`${token}\n`));
      connection.on("data", (chunk: string) => {
        data += chunk;
        if (data.length > 256) connection.destroy(new Error("invalid attestation"));
      });
      connection.on("end", () => resolve(data));
      connection.on("error", reject);
    });
    if (response !== baseURL || !/^http:\/\/127\.0\.0\.1:\d+$/.test(response)) {
      throw new Error("test URL does not match the live supervisor's preview");
    }
    return response;
  } catch (error) {
    throw new Error(REFUSAL, { cause: error });
  }
}
