import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'path';
import {defineConfig} from 'vite';

function portfolioStaticAssets() {
  return {
    name: 'portfolio-static-assets',
    apply: 'build' as const,
    generateBundle() {
      const files = [
        ['portfolio-data.json', path.resolve(__dirname, 'portfolio-data.json')],
        ['assets/images/profile-photo.jpg', path.resolve(__dirname, 'assets/images/profile-photo.jpg')],
        ...readdirSync(path.resolve(__dirname, 'src/assets/images')).map((file) => [
          `src/assets/images/${file}`,
          path.resolve(__dirname, 'src/assets/images', file),
        ]),
      ];
      const uploadDirectory = path.resolve(__dirname, 'assets/uploads');
      if (existsSync(uploadDirectory)) {
        files.push(...readdirSync(uploadDirectory).map((file) => [
          `assets/uploads/${file}`,
          path.resolve(uploadDirectory, file),
        ]));
      }

      for (const [fileName, sourcePath] of files) {
        this.emitFile({ type: 'asset', fileName, source: readFileSync(sourcePath) });
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), portfolioStaticAssets()],
    base: './',
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          about: path.resolve(__dirname, 'about.html'),
          skills: path.resolve(__dirname, 'skills.html'),
          projects: path.resolve(__dirname, 'projects.html'),
          certifications: path.resolve(__dirname, 'certifications.html'),
          codingProfiles: path.resolve(__dirname, 'coding-profiles.html'),
          achievements: path.resolve(__dirname, 'achievements.html'),
          contact: path.resolve(__dirname, 'contact.html'),
          manage: path.resolve(__dirname, 'manage.html'),
          adminLoginAlias: path.resolve(__dirname, 'admin/login.html'),
          adminDashboardAlias: path.resolve(__dirname, 'admin/dashboard.html'),
          adminLogin: path.resolve(__dirname, 'admin/login/index.html'),
          adminDashboard: path.resolve(__dirname, 'admin/dashboard/index.html'),
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
