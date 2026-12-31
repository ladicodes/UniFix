// The app shares its data code with the website: "@/lib/jobs" is looked for in src/ here first, then in ../frontend/src.
const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
const site = path.resolve(__dirname, "../frontend/src");
config.watchFolders = [...(config.watchFolders ?? []), site];

config.resolver.resolveRequest = (context, name, platform) => {
  if (context.originModulePath.startsWith(site)) {
    // The site's own client reads its settings from Vite, so the app has its own.
    if (name === "./api") return { type: "sourceFile", filePath: path.join(__dirname, "src/lib/api.ts") };
    // There must be one React, and it's the app's.
    if (!name.startsWith(".") && !name.startsWith("@/")) return context.resolveRequest({ ...context, originModulePath: path.join(__dirname, "package.json") }, name, platform);
  }
  return context.resolveRequest(context, name, platform);
};

module.exports = config;
