import { defineConfig } from "@apps-in-toss/web-framework/config";

export default defineConfig({
  appName: "modu-birthday",
  permissions: [],
  navigationBar: { withBackButton: true, withHomeButton: true },
  webView: { overScrollMode: "never" },
  webBundleDir: "dist",
});
