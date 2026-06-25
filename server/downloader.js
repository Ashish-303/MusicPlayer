const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const ffmpegStatic = require('ffmpeg-static');
const { BIN_PATH } = require('./setup-binary');

const DOWNLOADS_DEFAULT_DIR = path.join(__dirname, '..', 'downloads');

// Ensure default downloads folder exists
if (!fs.existsSync(DOWNLOADS_DEFAULT_DIR)) {
  fs.mkdirSync(DOWNLOADS_DEFAULT_DIR, { recursive: true });
}

/**
 * Sanitizes a string to be safe for Windows/Linux directory and file names.
 */
function sanitizeFilename(name) {
  if (!name) return 'Unknown';
  return name.replace(/[\\/:*?"<>|]/g, '_').trim();
}

/**
 * Gets metadata for a YouTube URL using yt-dlp --dump-json
 */
function getMetadata(url) {
  return new Promise((resolve, reject) => {
    const args = [
      '--dump-json',
      '--no-playlist',
      url
    ];

    const child = spawn(BIN_PATH, args);
    let stdoutData = '';
    let stderrData = '';

    child.stdout.on('data', (data) => {
      stdoutData += data.toString();
    });

    child.stderr.on('data', (data) => {
      stderrData += data.toString();
    });

    child.on('close', (code) => {
      if (code !== 0) {
        return reject(new Error(stderrData || `yt-dlp exited with code ${code}`));
      }

      try {
        const metadata = JSON.parse(stdoutData);
        resolve({
          id: metadata.id,
          title: metadata.title,
          artist: metadata.artist || metadata.creator || metadata.uploader || 'Unknown Artist',
          album: metadata.album || 'Single',
          duration: metadata.duration || 0,
          thumbnail: metadata.thumbnail || (metadata.thumbnails && metadata.thumbnails.length ? metadata.thumbnails[metadata.thumbnails.length - 1].url : ''),
          youtubeUrl: url,
          webpageUrl: metadata.webpage_url
        });
      } catch (err) {
        reject(new Error('Failed to parse metadata JSON'));
      }
    });
  });
}

/**
 * Downloads audio from YouTube, extracts audio, embeds thumbnail & tags,
 * categorizes it into an album subfolder, and tracks progress in real-time.
 */
function downloadAudio(url, options = {}, onProgress = () => {}) {
  return new Promise(async (resolve, reject) => {
    try {
      const format = options.format || 'mp3'; // 'mp3' or 'm4a'
      const quality = options.quality || '320k'; // '320k' or '192k' (for mp3)
      const baseDownloadsDir = options.downloadsDir || DOWNLOADS_DEFAULT_DIR;

      console.log(`[downloader] Fetching metadata for ${url}...`);
      onProgress(0, 'Fetching metadata...');
      const metadata = await getMetadata(url);

      // Use clean metadata passed in options if available, otherwise fallback to yt-dlp metadata
      const cleanTitle = options.title || metadata.title;
      const cleanArtist = options.artist || metadata.artist;
      const cleanAlbum = options.album || metadata.album || 'Single';
      const albumId = options.albumId || '';

      // Create sanitized album subfolder
      const sanitizedAlbumDir = sanitizeFilename(cleanAlbum);
      const albumDirPath = path.join(baseDownloadsDir, sanitizedAlbumDir);

      if (!fs.existsSync(albumDirPath)) {
        fs.mkdirSync(albumDirPath, { recursive: true });
      }

      const ffmpegDir = path.dirname(ffmpegStatic);
      
      // We name the file directly with sanitized title to keep it perfectly organized
      const sanitizedTitle = sanitizeFilename(cleanTitle);
      const outputPattern = path.join(albumDirPath, `${sanitizedTitle}.%(ext)s`);

      const args = [
        '--ffmpeg-location', ffmpegDir,
        '-x', // Extract audio
        '--audio-quality', format === 'mp3' ? (quality === '320k' ? '0' : '3') : '0', // 0 is best
        '--embed-thumbnail',
        '--add-metadata',
        '--no-playlist',
        '-o', outputPattern,
        url
      ];

      if (format === 'mp3') {
        args.push('--audio-format', 'mp3');
      } else {
        args.push('--audio-format', 'm4a');
      }

      console.log(`[downloader] Spawning yt-dlp to download: ${cleanArtist} - ${cleanTitle} inside album folder: ${sanitizedAlbumDir}`);
      onProgress(5, 'Starting download...');

      const child = spawn(BIN_PATH, args);
      let errorMsg = '';
      let finalFilePath = '';

      child.stdout.on('data', (data) => {
        const line = data.toString();

        // Parse download percentage
        const downloadMatch = line.match(/\[download\]\s+(\d+\.\d+)%/);
        if (downloadMatch) {
          const percent = parseFloat(downloadMatch[1]);
          const scaledPercent = 5 + (percent * 0.8);
          onProgress(Math.round(scaledPercent), `Downloading... (${Math.round(percent)}%)`);
        }

        // Parse post-processing stages
        if (line.includes('[ExtractAudio]')) {
          onProgress(90, 'Extracting audio...');
        } else if (line.includes('[Metadata]')) {
          onProgress(95, 'Embedding tags & metadata...');
        } else if (line.includes('[ThumbnailsConvertor]')) {
          onProgress(97, 'Processing cover art...');
        }

        // Catch the destination filename
        const destMatch = line.match(/Destination:\s+(.*)/);
        if (destMatch) {
          const matchedPath = destMatch[1].trim();
          if (matchedPath.endsWith('.' + format)) {
            finalFilePath = matchedPath;
          }
        }
      });

      child.stderr.on('data', (data) => {
        const line = data.toString();
        errorMsg += line;
        console.error(`[yt-dlp stderr] ${line.trim()}`);
      });

      child.on('close', async (code) => {
        if (code !== 0) {
          return reject(new Error(errorMsg || `Download failed with exit code ${code}`));
        }

        onProgress(98, 'Finalizing...');

        // Verify final file path
        if (!finalFilePath || !fs.existsSync(finalFilePath)) {
          const files = fs.readdirSync(albumDirPath);
          const matchedFile = files.find(f => f.includes(sanitizedTitle) && f.endsWith('.' + format));
          
          if (matchedFile) {
            finalFilePath = path.join(albumDirPath, matchedFile);
          } else {
            // Fallback: find most recently created file of that format in album folder
            const sortedFiles = files
              .filter(f => f.endsWith('.' + format))
              .map(f => ({ name: f, time: fs.statSync(path.join(albumDirPath, f)).mtime.getTime() }))
              .sort((a, b) => b.time - a.time);

            if (sortedFiles.length > 0) {
              finalFilePath = path.join(albumDirPath, sortedFiles[0].name);
            } else {
              return reject(new Error('Could not locate downloaded audio file'));
            }
          }
        }

        const filename = path.basename(finalFilePath);
        const relFilePath = path.join(sanitizedAlbumDir, filename); // relative path for the API to serve
        
        // Save the metadata helper JSON file in the album folder
        const metaFilePath = finalFilePath.slice(0, -path.extname(finalFilePath).length) + '.metadata.json';
        const fileMetadata = {
          id: metadata.id, // YouTube Video ID
          title: cleanTitle,
          artist: cleanArtist,
          album: cleanAlbum,
          albumId: albumId,
          duration: metadata.duration || 0,
          thumbnail: metadata.thumbnail || (metadata.thumbnails && metadata.thumbnails.length ? metadata.thumbnails[metadata.thumbnails.length - 1].url : ''),
          youtubeUrl: url,
          filename: relFilePath, // Save the relative path (including album folder) to filename
          format,
          downloadedAt: new Date().toISOString(),
          size: fs.statSync(finalFilePath).size
        };

        fs.writeFileSync(metaFilePath, JSON.stringify(fileMetadata, null, 2));
        console.log(`[downloader] Download complete: ${finalFilePath}`);
        
        onProgress(100, 'Done!');
        resolve(fileMetadata);
      });
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = {
  getMetadata,
  downloadAudio,
  DOWNLOADS_DEFAULT_DIR
};
