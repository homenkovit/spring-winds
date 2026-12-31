import { execFile } from "node:child_process";
import { promisify } from "node:util";

export async function run(
	program: string,
	args: string[],
	{ cwd, input = "" }: { cwd?: string; input?: string } = {},
): Promise<string> {
	const running = promisify(execFile)(program, args, { cwd });
	// A program may finish without reading its input. Whether it failed, its exit code tells.
	running.child.stdin?.on("error", () => {});
	running.child.stdin?.end(input);
	try {
		return (await running).stdout;
	} catch (error) {
		const { stderr, stdout, message } = error as Error & { stderr?: string; stdout?: string };
		throw new Error(`${program} failed: ${stderr?.trim() || message}\n${stdout ?? ""}`.trim());
	}
}
