/**
 * scripts/gemini-check.ts — prove Gemini connectivity.
 *   tsx scripts/gemini-check.ts
 */
import { loadDevVars } from "./_env";
loadDevVars();
import { callGemini } from "@/lib/ai/providers/gemini";

async function main() {
  try {
    const res = await callGemini("Respond with only the word READY", "flash");
    console.log("GEMINI RESPONSE:", JSON.stringify(res.trim()));
  } catch (e) {
    console.error("gemini check failed:", (e as Error).message);
    process.exitCode = 1;
  }
}

main();
