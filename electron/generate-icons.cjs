const { app, BrowserWindow } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

app.disableHardwareAcceleration();

const THEMES = ['coffee', 'dark', 'light', 'sepia', 'nord', 'catppuccin'];

const THEME_FRAMES = {
  coffee: { bg: '#1e1916', border: '#c47254' },
  dark: { bg: '#13161f', border: '#60a5fa' },
  light: { bg: '#fbf9f5', border: '#c47254' },
  sepia: { bg: '#f4ecd8', border: '#8c5332' },
  nord: { bg: '#2e3440', border: '#88c0d0' },
  catppuccin: { bg: '#1e1e2e', border: '#cba6f7' },
};

function wrapWithFrame(svgContent, theme) {
  const frame = THEME_FRAMES[theme] || THEME_FRAMES.coffee;
  const withViewBox = svgContent.replace('viewBox="115 115 282 282"', 'viewBox="0 0 512 512"');
  const frameMarkup = `  <rect width="512" height="512" rx="112" fill="${frame.bg}" />\n  <rect x="20" y="20" width="472" height="472" rx="96" fill="none" stroke="${frame.border}" stroke-width="12" opacity="0.72" />\n`;
  return withViewBox.replace(/(<svg[^>]*>\s*)/, `$1${frameMarkup}`);
}

async function svgToPngBuffer(win, svgContent, size) {
  const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgContent)}`;
  const pngDataUrl = await win.webContents.executeJavaScript(`
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = ${size};
        canvas.height = ${size};
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, ${size}, ${size});
        ctx.drawImage(img, 0, 0, ${size}, ${size});
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = (err) => reject(String(err));
      img.src = ${JSON.stringify(svgDataUrl)};
    })
  `);
  const base64 = pngDataUrl.replace(/^data:image\/png;base64,/, '');
  return Buffer.from(base64, 'base64');
}

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    show: false,
    width: 512,
    height: 512,
    webPreferences: { offscreen: false },
  });

  try {
    await win.loadURL('data:text/html;charset=utf-8,<!doctype html><html><body></body></html>');

    const resourcesDir = path.join(__dirname, 'resources');
    const iconsDir = path.join(resourcesDir, 'icons');
    fs.mkdirSync(iconsDir, { recursive: true });

    for (const themeId of THEMES) {
      const svgPath = path.join(__dirname, '..', 'src', 'assets', 'brand', 'themes', `logo-${themeId}.svg`);
      const rawSvg = fs.readFileSync(svgPath, 'utf-8');
      const svgContent = wrapWithFrame(rawSvg, themeId);
      const png256 = await svgToPngBuffer(win, svgContent, 256);
      fs.writeFileSync(path.join(iconsDir, `icon-${themeId}.png`), png256);

      if (themeId === 'coffee') {
        const png512 = await svgToPngBuffer(win, svgContent, 512);
        fs.writeFileSync(path.join(resourcesDir, 'icon.png'), png512);
      }
    }

    console.log('Generated icon.png (512x512) and 6 theme PNGs (256x256) in electron/resources/.');
  } finally {
    win.destroy();
    app.quit();
  }
}).catch((err) => {
  console.error('Error generating icons:', err);
  process.exit(1);
});
