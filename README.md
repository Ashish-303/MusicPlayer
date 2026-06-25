# YouTube Music Downloader & Player

A modern, high-quality YouTube music downloader and player with a beautiful interactive interface featuring both modern and retro/vinyl player skins, built-in search, dynamic lyrics fetching, and a local music library.

---

## Features

- **Music Search**: Search for any song or artist on YouTube directly from the app.
- **High-Quality Audio Downloader**: Downloads audio files in high quality using `yt-dlp` and processes them using `ffmpeg`.
- **Dynamic Lyrics**: Automatically retrieves and displays lyrics for your playing tracks.
- **Dual Player Skins**:
  - **Modern Player**: A clean, sleek, glassmorphism UI.
  - **Vinyl/Retro Player**: An interactive vinyl player animation that spins when music is playing.
- **Local Library**: Access, manage, and play your downloaded music offline.
- **Interactive Queue**: Manage your current playlist queue seamlessly.

---

## Tech Stack

- **Frontend**: React, Vite, Vanilla CSS, Lucide React Icons
- **Backend**: Node.js, Express, `yt-dlp` (auto-downloaded), `ffmpeg-static` (bundled), Cheerio (lyrics scraping), `node-youtube-music` (search API)

---

## Prerequisites

Before starting, ensure you have the following installed:
- [Node.js](https://nodejs.org/) (v16 or higher recommended)
- npm (comes with Node.js)

*Note: `ffmpeg` is bundled within the project dependencies (`ffmpeg-static`), so you do not need to install it manually on your system.*

---

## Installation & Setup

Follow these steps to get the project running locally:

### 1. Clone the Repository
```bash
git clone https://github.com/Ashish-303/MusicPlayer.git
cd MusicPlayer
```

### 2. Install Server & Dev Dependencies
Install the root-level dependencies (Express server and development tools):
```bash
npm install
```

### 3. Run the Setup Script
Run the automated setup command. This script will:
- Download the correct `yt-dlp` binary for your operating system (Windows/macOS/Linux).
- Install all frontend dependencies inside the `client/` directory.
```bash
npm run setup
```

---

## Running the Application

Once the installation is complete, you can start the development server:

```bash
npm run dev
```

This command runs both the backend server (on `http://localhost:5000`) and the React client (on `http://localhost:5173`) concurrently.

Open your browser and navigate to:
👉 **[http://localhost:5173](http://localhost:5173)**

---

## Project Structure

```text
MusicPlayer/
├── client/                 # React Frontend (Vite)
│   ├── src/
│   │   ├── assets/         # Images and icons
│   │   ├── components/     # UI Components (Player, Library, VinylPlayer, Lyrics, etc.)
│   │   ├── App.jsx         # Main React App Component
│   │   └── index.css       # Global styles and design system
│   └── package.json
├── server/                 # Express Backend
│   ├── downloader.js       # Audio downloading logic
│   ├── lyrics.js           # Lyrics fetching service
│   ├── setup-binary.js     # yt-dlp binary downloader script
│   └── index.js            # Server entry point
├── bin/                    # yt-dlp binary (created/populated on setup)
├── downloads/              # Downloaded music files (.mp3 + .json metadata)
├── package.json            # Root configuration
└── README.md               # Project documentation
```

---

## License

Private / Personal Project. Created by [Ashish-303](https://github.com/Ashish-303).
