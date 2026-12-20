
const { defineConfig } = require("vite");
const react = require("@vitejs/plugin-react");
const path = require("path");

module.exports = defineConfig({
  root: __dirname,

  plugins: [react()],

  server: {
    port: 5173,
    host: "localhost",
    proxy: {
      "/api": "http://localhost:4000"
    }
  },

  build: {
    outDir: path.resolve(__dirname, "dist"),
    emptyOutDir: true
  }
});
