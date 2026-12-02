// vite.config.ts
import { defineConfig } from "file:///D:/AI_Workspace/JustDoIt/node_modules/vite/dist/node/index.js";
import react from "file:///D:/AI_Workspace/JustDoIt/node_modules/@vitejs/plugin-react/dist/index.js";

// package.json
var package_default = {
  name: "justdoit",
  private: true,
  version: "1.1.3",
  type: "module",
  description: "JustDoIt \xB7 \u8BAD\u7EC3\u8BB0\u5F55\u5668\uFF08Web \u6838\u5FC3 + Capacitor \u58F3\uFF09",
  scripts: {
    dev: "vite --host 127.0.0.1",
    build: "tsc -b && vite build",
    preview: "vite preview --host 127.0.0.1",
    test: "vitest run",
    "build:android": "vite build && cap sync android",
    "android:sync": "cap sync android",
    "android:open": "cap open android",
    "test:e2e": "node scripts/e2e.mjs",
    apk: "node scripts/pack-apk.mjs"
  },
  dependencies: {
    "@capacitor/android": "^6.2.4",
    "@capacitor/app": "^6.0.3",
    "@capacitor/cli": "^6.2.4",
    "@capacitor/core": "^6.2.4",
    "@capacitor/filesystem": "^6.0.4",
    "@capacitor/share": "^6.0.4",
    react: "^18.3.1",
    "react-dom": "^18.3.1",
    xlsx: "^0.18.5"
  },
  devDependencies: {
    "@types/react": "^18.3.12",
    "@types/react-dom": "^18.3.1",
    "@vitejs/plugin-react": "^4.3.4",
    playwright: "^1.65.2",
    typescript: "^5.6.3",
    vite: "^5.4.11",
    vitest: "^2.1.8"
  }
};

// vite.config.ts
var vite_config_default = defineConfig({
  // 版本号单一来源：package.json
  base: "./",
  plugins: [react()],
  define: { __APP_VERSION__: JSON.stringify(package_default.version) },
  server: { port: 5178 },
  build: { outDir: "dist", assetsInlineLimit: 0 }
});
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiLCAicGFja2FnZS5qc29uIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZGlybmFtZSA9IFwiRDpcXFxcQUlfV29ya3NwYWNlXFxcXEp1c3REb0l0XCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCJEOlxcXFxBSV9Xb3Jrc3BhY2VcXFxcSnVzdERvSXRcXFxcdml0ZS5jb25maWcudHNcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfaW1wb3J0X21ldGFfdXJsID0gXCJmaWxlOi8vL0Q6L0FJX1dvcmtzcGFjZS9KdXN0RG9JdC92aXRlLmNvbmZpZy50c1wiO2ltcG9ydCB7IGRlZmluZUNvbmZpZyB9IGZyb20gJ3ZpdGUnXG5pbXBvcnQgcmVhY3QgZnJvbSAnQHZpdGVqcy9wbHVnaW4tcmVhY3QnXG5pbXBvcnQgcGtnIGZyb20gJy4vcGFja2FnZS5qc29uJ1xuXG5leHBvcnQgZGVmYXVsdCBkZWZpbmVDb25maWcoe1xuICAvLyBcdTcyNDhcdTY3MkNcdTUzRjdcdTUzNTVcdTRFMDBcdTY3NjVcdTZFOTBcdUZGMUFwYWNrYWdlLmpzb25cbiAgYmFzZTogJy4vJyxcbiAgcGx1Z2luczogW3JlYWN0KCldLFxuICBkZWZpbmU6IHsgX19BUFBfVkVSU0lPTl9fOiBKU09OLnN0cmluZ2lmeShwa2cudmVyc2lvbikgfSxcbiAgc2VydmVyOiB7IHBvcnQ6IDUxNzggfSxcbiAgYnVpbGQ6IHsgb3V0RGlyOiAnZGlzdCcsIGFzc2V0c0lubGluZUxpbWl0OiAwIH0sXG59KVxuIiwgIntcbiAgXCJuYW1lXCI6IFwianVzdGRvaXRcIixcbiAgXCJwcml2YXRlXCI6IHRydWUsXG4gIFwidmVyc2lvblwiOiBcIjEuMS4zXCIsXG4gIFwidHlwZVwiOiBcIm1vZHVsZVwiLFxuICBcImRlc2NyaXB0aW9uXCI6IFwiSnVzdERvSXQgXHUwMEI3IFx1OEJBRFx1N0VDM1x1OEJCMFx1NUY1NVx1NTY2OFx1RkYwOFdlYiBcdTY4MzhcdTVGQzMgKyBDYXBhY2l0b3IgXHU1OEYzXHVGRjA5XCIsXG4gIFwic2NyaXB0c1wiOiB7XG4gICAgXCJkZXZcIjogXCJ2aXRlIC0taG9zdCAxMjcuMC4wLjFcIixcbiAgICBcImJ1aWxkXCI6IFwidHNjIC1iICYmIHZpdGUgYnVpbGRcIixcbiAgICBcInByZXZpZXdcIjogXCJ2aXRlIHByZXZpZXcgLS1ob3N0IDEyNy4wLjAuMVwiLFxuICAgIFwidGVzdFwiOiBcInZpdGVzdCBydW5cIixcbiAgICBcImJ1aWxkOmFuZHJvaWRcIjogXCJ2aXRlIGJ1aWxkICYmIGNhcCBzeW5jIGFuZHJvaWRcIixcbiAgICBcImFuZHJvaWQ6c3luY1wiOiBcImNhcCBzeW5jIGFuZHJvaWRcIixcbiAgICBcImFuZHJvaWQ6b3BlblwiOiBcImNhcCBvcGVuIGFuZHJvaWRcIixcbiAgICBcInRlc3Q6ZTJlXCI6IFwibm9kZSBzY3JpcHRzL2UyZS5tanNcIixcbiAgICBcImFwa1wiOiBcIm5vZGUgc2NyaXB0cy9wYWNrLWFway5tanNcIlxuICB9LFxuICBcImRlcGVuZGVuY2llc1wiOiB7XG4gICAgXCJAY2FwYWNpdG9yL2FuZHJvaWRcIjogXCJeNi4yLjRcIixcbiAgICBcIkBjYXBhY2l0b3IvYXBwXCI6IFwiXjYuMC4zXCIsXG4gICAgXCJAY2FwYWNpdG9yL2NsaVwiOiBcIl42LjIuNFwiLFxuICAgIFwiQGNhcGFjaXRvci9jb3JlXCI6IFwiXjYuMi40XCIsXG4gICAgXCJAY2FwYWNpdG9yL2ZpbGVzeXN0ZW1cIjogXCJeNi4wLjRcIixcbiAgICBcIkBjYXBhY2l0b3Ivc2hhcmVcIjogXCJeNi4wLjRcIixcbiAgICBcInJlYWN0XCI6IFwiXjE4LjMuMVwiLFxuICAgIFwicmVhY3QtZG9tXCI6IFwiXjE4LjMuMVwiLFxuICAgIFwieGxzeFwiOiBcIl4wLjE4LjVcIlxuICB9LFxuICBcImRldkRlcGVuZGVuY2llc1wiOiB7XG4gICAgXCJAdHlwZXMvcmVhY3RcIjogXCJeMTguMy4xMlwiLFxuICAgIFwiQHR5cGVzL3JlYWN0LWRvbVwiOiBcIl4xOC4zLjFcIixcbiAgICBcIkB2aXRlanMvcGx1Z2luLXJlYWN0XCI6IFwiXjQuMy40XCIsXG4gICAgXCJwbGF5d3JpZ2h0XCI6IFwiXjEuNjUuMlwiLFxuICAgIFwidHlwZXNjcmlwdFwiOiBcIl41LjYuM1wiLFxuICAgIFwidml0ZVwiOiBcIl41LjQuMTFcIixcbiAgICBcInZpdGVzdFwiOiBcIl4yLjEuOFwiXG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7QUFBZ1EsU0FBUyxvQkFBb0I7QUFDN1IsT0FBTyxXQUFXOzs7QUNEbEI7QUFBQSxFQUNFLE1BQVE7QUFBQSxFQUNSLFNBQVc7QUFBQSxFQUNYLFNBQVc7QUFBQSxFQUNYLE1BQVE7QUFBQSxFQUNSLGFBQWU7QUFBQSxFQUNmLFNBQVc7QUFBQSxJQUNULEtBQU87QUFBQSxJQUNQLE9BQVM7QUFBQSxJQUNULFNBQVc7QUFBQSxJQUNYLE1BQVE7QUFBQSxJQUNSLGlCQUFpQjtBQUFBLElBQ2pCLGdCQUFnQjtBQUFBLElBQ2hCLGdCQUFnQjtBQUFBLElBQ2hCLFlBQVk7QUFBQSxJQUNaLEtBQU87QUFBQSxFQUNUO0FBQUEsRUFDQSxjQUFnQjtBQUFBLElBQ2Qsc0JBQXNCO0FBQUEsSUFDdEIsa0JBQWtCO0FBQUEsSUFDbEIsa0JBQWtCO0FBQUEsSUFDbEIsbUJBQW1CO0FBQUEsSUFDbkIseUJBQXlCO0FBQUEsSUFDekIsb0JBQW9CO0FBQUEsSUFDcEIsT0FBUztBQUFBLElBQ1QsYUFBYTtBQUFBLElBQ2IsTUFBUTtBQUFBLEVBQ1Y7QUFBQSxFQUNBLGlCQUFtQjtBQUFBLElBQ2pCLGdCQUFnQjtBQUFBLElBQ2hCLG9CQUFvQjtBQUFBLElBQ3BCLHdCQUF3QjtBQUFBLElBQ3hCLFlBQWM7QUFBQSxJQUNkLFlBQWM7QUFBQSxJQUNkLE1BQVE7QUFBQSxJQUNSLFFBQVU7QUFBQSxFQUNaO0FBQ0Y7OztBRGpDQSxJQUFPLHNCQUFRLGFBQWE7QUFBQTtBQUFBLEVBRTFCLE1BQU07QUFBQSxFQUNOLFNBQVMsQ0FBQyxNQUFNLENBQUM7QUFBQSxFQUNqQixRQUFRLEVBQUUsaUJBQWlCLEtBQUssVUFBVSxnQkFBSSxPQUFPLEVBQUU7QUFBQSxFQUN2RCxRQUFRLEVBQUUsTUFBTSxLQUFLO0FBQUEsRUFDckIsT0FBTyxFQUFFLFFBQVEsUUFBUSxtQkFBbUIsRUFBRTtBQUNoRCxDQUFDOyIsCiAgIm5hbWVzIjogW10KfQo=
