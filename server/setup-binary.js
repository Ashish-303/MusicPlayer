const fs = require('fs');
const path = require('path');
const https = require('https');

const BIN_DIR = path.join(__dirname, '..', 'bin');
const IS_WIN = process.platform === 'win32';
const BIN_NAME = IS_WIN ? 'yt-dlp.exe' : 'yt-dlp';
const BIN_PATH = path.join(BIN_DIR, BIN_NAME);
const DOWNLOAD_URL = IS_WIN
  ? 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe'
  : 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp';

function ensureDirectoryExists(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      // Handle redirects
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return downloadFile(res.headers.location, dest).then(resolve).catch(reject);
      }

      if (res.statusCode !== 200) {
        return reject(new Error(`Failed to download: Status Code ${res.statusCode}`));
      }

      const fileStream = fs.createWriteStream(dest);
      res.pipe(fileStream);

      fileStream.on('finish', () => {
        fileStream.close();
        resolve();
      });

      fileStream.on('error', (err) => {
        fs.unlink(dest, () => {}); // Delete temp file
        reject(err);
      });
    }).on('error', reject);
  });
}

async function setup() {
  try {
    ensureDirectoryExists(BIN_DIR);

    if (fs.existsSync(BIN_PATH)) {
      console.log(`[setup-binary] yt-dlp binary already exists at: ${BIN_PATH}`);
      return BIN_PATH;
    }

    console.log(`[setup-binary] Downloading yt-dlp from ${DOWNLOAD_URL}...`);
    console.log('[setup-binary] This might take a moment...');
    
    await downloadFile(DOWNLOAD_URL, BIN_PATH);

    if (!IS_WIN) {
      fs.chmodSync(BIN_PATH, '755'); // Make it executable on Linux/macOS
    }

    console.log(`[setup-binary] yt-dlp successfully downloaded and set up at: ${BIN_PATH}`);
    return BIN_PATH;
  } catch (error) {
    console.error('[setup-binary] Error setting up yt-dlp binary:', error);
    process.exit(1);
  }
}

// Allow running directly
if (require.main === module) {
  setup();
}

module.exports = { setup, BIN_PATH };
