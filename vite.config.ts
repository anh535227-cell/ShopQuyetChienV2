import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          const indexHtmlPath = path.join(distDir, 'index.html');
          if (!fs.existsSync(indexHtmlPath)) {
            return;
          }

          const mimeByExt: Record<string, string> = {
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.png': 'image/png',
            '.webp': 'image/webp',
            '.svg': 'image/svg+xml',
            '.gif': 'image/gif',
          };

          const inlineAssetUrls = (text: string): string => {
            const cache = new Map<string, string>();
            return text.replace(/\/(?:src\/)?assets\/[^"'`\s)\\]+/g, (assetUrl) => {
              const cached = cache.get(assetUrl);
              if (cached !== undefined) return cached;

              const diskPath = assetUrl.startsWith('/src/assets/')
                ? path.resolve(__dirname, assetUrl.slice(1))
                : path.resolve(__dirname, 'public', assetUrl.slice(1));

              if (!fs.existsSync(diskPath) || !fs.statSync(diskPath).isFile()) {
                cache.set(assetUrl, assetUrl);
                return assetUrl;
              }

              const ext = path.extname(diskPath).toLowerCase();
              const mime = mimeByExt[ext];
              if (!mime) {
                cache.set(assetUrl, assetUrl);
                return assetUrl;
              }

              const dataUri = `data:${mime};base64,${fs.readFileSync(diskPath).toString('base64')}`;
              cache.set(assetUrl, dataUri);
              return dataUri;
            });
          };

          let standaloneHtml = fs.readFileSync(indexHtmlPath, 'utf8');

          const cssMatch = standaloneHtml.match(
            /<link\s+rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*\/?>/i
          );
          if (cssMatch) {
            const cssPath = path.join(distDir, cssMatch[1].slice(1));
            if (fs.existsSync(cssPath)) {
              const cssContent = inlineAssetUrls(fs.readFileSync(cssPath, 'utf8'));
              standaloneHtml = standaloneHtml.replace(
                cssMatch[0],
                () => `<style>${cssContent}</style>`
              );
            }
          }

          const jsMatch = standaloneHtml.match(
            /<script\s+type="module"[^>]*src="(\/assets\/[^"]+\.js)"[^>]*><\/script>/i
          );
          if (jsMatch) {
            const jsPath = path.join(distDir, jsMatch[1].slice(1));
            if (fs.existsSync(jsPath)) {
              const rawJs = inlineAssetUrls(fs.readFileSync(jsPath, 'utf8'));
              const safeJs = rawJs.split('</script').join('<\\/script');
              standaloneHtml = standaloneHtml.replace(jsMatch[0], () => '');
              standaloneHtml = standaloneHtml.replace(
                '</body>',
                () => `<script type="module">${safeJs}</script></body>`
              );
            }
          }

          const outputs = [
            path.join(distDir, 'Shop-Tien-Anh-Quyet-Chien.html'),
            path.resolve(__dirname, 'Shop-Tien-Anh-Quyet-Chien.html'),
            path.resolve(__dirname, 'public', 'Shop-Tien-Anh-Quyet-Chien.html'),
          ];
          const artifactDir = path.resolve(
            __dirname,
            '.aistudio/artifacts/brain/913d419c-54cf-48e0-ad2e-c61bb3830709'
          );
          if (fs.existsSync(artifactDir)) {
            outputs.push(path.join(artifactDir, 'Shop-Tien-Anh-Quyet-Chien.html'));
          }

          for (const outPath of outputs) {
            fs.writeFileSync(outPath, standaloneHtml, 'utf8');
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
