import { Config } from "@remotion/cli/config";
import { existsSync } from "fs";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
// Use a pre-installed Chromium when available (cloud sessions block the auto-download)
const local = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
if (existsSync(local)) Config.setBrowserExecutable(local);
