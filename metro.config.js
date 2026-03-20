const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);

config.resolver = config.resolver || {};

config.resolver.blockList = [
  /\.local[/\\]/,
  /node_modules[/\\].*[/\\]node_modules[/\\](?!expo|react-native|@react-native|@expo)/,
];

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (
    moduleName === "semver/functions/satisfies" ||
    moduleName === "semver/functions/prerelease"
  ) {
    return {
      filePath: path.resolve(__dirname, "semver-stub.js"),
      type: "sourceFile",
    };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
