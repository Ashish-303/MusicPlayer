const cheerio = require('cheerio');

/**
 * Searches Genius for a song and scrapes its lyrics.
 * No API key required!
 */
async function scrapeLyrics(artist, title) {
  try {
    const query = `${artist} ${title}`.trim();
    console.log(`[lyrics] Searching Genius for: "${query}"`);
    
    // 1. Search Genius using their public multi-search endpoint
    const searchUrl = `https://genius.com/api/search/multi?q=${encodeURIComponent(query)}`;
    const searchRes = await fetch(searchUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });

    if (!searchRes.ok) {
      throw new Error(`Genius search failed with status: ${searchRes.status}`);
    }

    const searchJson = await searchRes.json();
    
    // Find the 'song' section in search results
    const sections = searchJson.response.sections;
    const songSection = sections.find(sec => sec.type === 'song');
    
    if (!songSection || !songSection.hits || songSection.hits.length === 0) {
      throw new Error('No lyrics found for this song on Genius');
    }

    // Get the URL of the first song result
    const bestHit = songSection.hits[0].result;
    const lyricsUrl = bestHit.url;
    const songTitle = bestHit.title;
    const songArtist = bestHit.primary_artist.name;

    console.log(`[lyrics] Found match: "${songArtist} - ${songTitle}" at URL: ${lyricsUrl}`);

    // 2. Fetch the lyrics page
    const lyricsPageRes = await fetch(lyricsUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });

    if (!lyricsPageRes.ok) {
      throw new Error(`Failed to fetch lyrics page: Status ${lyricsPageRes.status}`);
    }

    const html = await lyricsPageRes.text();
    
    // 3. Parse lyrics using Cheerio
    const $ = cheerio.load(html);
    let lyrics = '';

    // Genius stores lyrics inside elements with data-lyrics-container="true"
    const containers = $('div[data-lyrics-container="true"]');

    if (containers.length > 0) {
      containers.each((i, elem) => {
        // Convert <br> tags to newlines before extracting text
        $(elem).find('br').replaceWith('\n');
        
        // Also handle <a> tags or inner divs if necessary, but just converting <br> is usually enough
        let containerText = $(elem).text().trim();
        
        // Add a newline between containers if there are multiple
        if (lyrics && containerText) {
          lyrics += '\n\n';
        }
        lyrics += containerText;
      });
    } else {
      // Fallback: Older Genius layout or different container style
      // Sometimes it's inside a div with class "lyrics"
      const oldContainer = $('.lyrics');
      if (oldContainer.length > 0) {
        lyrics = oldContainer.text().trim();
      }
    }

    if (!lyrics) {
      // If we still didn't find it, try a broad regex/text search for lyrics-like text
      throw new Error('Could not extract lyrics content from the page structure');
    }

    // Clean up double spaces/newlines that can happen during parsing
    lyrics = lyrics
      .replace(/\n{3,}/g, '\n\n') // Normalize multiple empty lines
      .trim();

    return {
      title: songTitle,
      artist: songArtist,
      lyrics: lyrics,
      url: lyricsUrl,
      thumbnail: bestHit.song_art_image_thumbnail_url
    };
  } catch (error) {
    console.error(`[lyrics] Error fetching lyrics:`, error.message);
    throw error;
  }
}

module.exports = { scrapeLyrics };
