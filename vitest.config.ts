import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
    resolve: {
        alias: {
            "@": fileURLToPath(new URL("./src", import.meta.url))
        }
    },
    define: {
        IS_DEV: "false"
    },
    test: {
        include: ["tests/**/*.test.ts"],
        environment: "node",
        setupFiles: ["tests/setup.ts"]
    }
});
