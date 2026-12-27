import tailwindcss from "@tailwindcss/vite";
import { fileRoutes } from "filesystem-routing/vite";
import { defineConfig, lazyPlugins } from "vite-plus";
import solid from "@solidjs/vite-plugin";
import solidV2 from "eslint-plugin-solid/configs/v2";

export default defineConfig({
  staged: {
    "!(*.rs)": "vp check --fix",
    "*.rs": "rustfmt --edition 2024",
  },
  fmt: {},
  lint: {
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }, "eslint-plugin-solid"],
    settings: solidV2.settings,
    rules: {
      ...solidV2.rules,
      "vite-plus/prefer-vite-plus-imports": "error",
    },
    options: { typeAware: true, typeCheck: true },
  },
  plugins: lazyPlugins(() => [
    solid({ start: true, diagnostics: true }),
    fileRoutes({ types: "src/file-routes.gen.d.ts" }),
    tailwindcss(),
  ]),
  clearScreen: false,
  server: {
    strictPort: false,
    port: 3000,
  },
  build: {
    target: "esnext",
    assetsInlineLimit: 0,
  },
});
