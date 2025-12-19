import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // Isto permite o acesso pela rede (IP)
    port: 5173, // Fixamos a porta para garantir que o endereço não muda
  },
});
