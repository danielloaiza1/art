import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base relativa: funciona en la raíz de un dominio y en usuario.github.io/repo/
export default defineConfig({ base: './', plugins: [react()] });
