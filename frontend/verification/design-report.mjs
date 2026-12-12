import { spawnSync } from "node:child_process"

for (const platform of ["web", "mobile"]) {
  const scan = spawnSync(process.execPath,
    ["tools/unslop/detect.js", "src", "--platform", platform, "--json"],
    { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 })
  if (![0, 2].includes(scan.status)) throw scan.error ?? Error(scan.stderr || "Scan failed")
  const report = JSON.parse(scan.stdout)
  if (!report.filesScanned || report.unreadable.length || report.skipped.length)
    throw Error("Incomplete coverage: " + JSON.stringify([report.unreadable, report.skipped]))
  console.log(platform, report.filesScanned, "files,", report.findings.length, "review suggestions")
  for (const item of report.findings)
    console.log(item.file, item.line, item.rule, item.message)
}
