import { defineConfig } from "vite";
import * as path from "path";

export default defineConfig({
    build: {
        outDir: "lib",
        sourcemap: true,
        lib: {
            entry: path.resolve(__dirname, "packages/amit/src/index.ts"),
            name: "pma-functions",
            fileName: (format) => `pma.${format}.js`,
            formats: ["es"]
        },
    },
});
