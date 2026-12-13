import { VitePWA } from "vite-plugin-pwa";
export default {
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "StatForge",
        short_name: "StatForge",
        theme_color: "#111314",
        background_color: "#101214",
        display: "standalone",
        icons: [192, 512].map((n) => ({
          src: "/icon-" + n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
        })),
      },
      workbox: { globPatterns: ["**/*.{js,css,html,woff2,png,svg}"] },
    }),
  ],
};
