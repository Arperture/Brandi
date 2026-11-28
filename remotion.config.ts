import { Config } from "@remotion/cli/config";
import fs from "fs";
import path from "path";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setConcurrency(4);

// Use a local headless Chromium when one is available (REMOTION_BROWSER wins);
// otherwise Remotion downloads its own.
const findLocalBrowser = (): string | null => {
  if (process.env.REMOTION_BROWSER) return process.env.REMOTION_BROWSER;
  const root = "/opt/pw-browsers";
  if (!fs.existsSync(root)) return null;
  for (const dir of fs.readdirSync(root).filter((d) => d.startsWith("chromium_headless_shell-")).sort().reverse()) {
    for (const sub of fs.readdirSync(path.join(root, dir))) {
      for (const bin of ["chrome-headless-shell", "headless_shell"]) {
        const p = path.join(root, dir, sub, bin);
        if (fs.existsSync(p)) return p;
      }
    }
  }
  return null;
};
const browser = findLocalBrowser();
if (browser) Config.setBrowserExecutable(browser);
