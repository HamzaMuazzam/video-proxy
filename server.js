const express = require('express');
const cors = require('cors');
const axios = require('axios');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Range'],
    credentials: false
}));
app.use(morgan('combined'));
app.use(express.static('public'));

// Base URLs for different streaming servers
const STREAMING_BASE_URLS = {
  'iptv.homenet.com.pk': 'https://iptv.homenet.com.pk',
  'live.incableinternet.com': 'https://live.incableinternet.com'
};

// Load channels data
const loadChannelsData = () => {
  try {
    const data = fs.readFileSync(path.join(__dirname, 'data', 'channels.json'), 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error loading channels data:', error);
    return { channels: [], settings: {} };
  }
};

// Handle preflight OPTIONS requests
app.options('*', (req, res) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, Range');
    res.sendStatus(200);
});

// Proxy endpoint for HLS playlist (.m3u8 files)
app.get('/proxy/playlist/:filename', async (req, res) => {
  try {
    const { filename } = req.params;
    
    // Only handle .m3u8 files in this endpoint
    if (!filename.endsWith('.m3u8')) {
      return res.status(400).json({ error: 'This endpoint only handles .m3u8 files' });
    }
    
    // Determine the base URL based on the filename pattern
    let baseUrl;
    if (filename.includes('QCZ86p6-0oo') || filename.includes('LqwCElBS83g') || filename.includes('ygickIkmXhM')) {
      baseUrl = STREAMING_BASE_URLS['live.incableinternet.com'];
    } else {
      baseUrl = STREAMING_BASE_URLS['iptv.homenet.com.pk'];
    }
    
    const playlistUrl = `${baseUrl}/v/${filename}`;
    
    console.log(`Fetching playlist: ${playlistUrl}`);
    
    const response = await axios.get(playlistUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'application/vnd.apple.mpegurl, application/x-mpegURL, application/octet-stream, */*',
        'Accept-Language': 'en-US,en;q=0.9',
        'Cache-Control': 'no-cache'
      },
      timeout: 10000
    });

    // Modify the playlist to use our proxy for segments
    let playlistContent = response.data;
    
    // Replace EXT-X-MAP URI (initialization segment)
    playlistContent = playlistContent.replace(
      /#EXT-X-MAP:URI="([^"]+\.m4s)"/g,
      '#EXT-X-MAP:URI="/proxy/segment/$1"'
    );
    
    // Replace regular segment filenames (lines that are just filenames)
    playlistContent = playlistContent.replace(
      /^([^#\s][^\s]*\.(m4s|ts))$/gm,
      '/proxy/segment/$1'
    );
    
    // Also replace any full URLs if they exist
    playlistContent = playlistContent.replace(
      /(https:\/\/[^\/]+\/v\/[^\s]+\.(m4s|ts))/g,
      (match) => {
        const segmentFilename = match.split('/').pop();
        return `/proxy/segment/${segmentFilename}`;
      }
    );

    // Set appropriate headers for HLS playlist
    res.set({
      'Content-Type': 'application/vnd.apple.mpegurl',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET',
      'Access-Control-Allow-Headers': 'Range',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });

    res.send(playlistContent);
    
  } catch (error) {
    console.error('Error fetching playlist:', error.message);
    res.status(500).json({ 
      error: 'Failed to fetch playlist',
      message: error.message 
    });
  }
});

// Proxy endpoint for video segments (.m4s and .ts files)
app.get('/proxy/segment/:filename', async (req, res) => {
  try {
    const { filename } = req.params;
    
    // Handle both .m4s and .ts files
    if (!filename.endsWith('.m4s') && !filename.endsWith('.ts')) {
      return res.status(400).json({ error: 'This endpoint only handles .m4s and .ts files' });
    }
    
    // Determine the base URL based on the filename pattern
    let baseUrl;
    if (filename.includes('QCZ86p6-0oo') || filename.includes('LqwCElBS83g') || filename.includes('ygickIkmXhM')) {
      baseUrl = STREAMING_BASE_URLS['live.incableinternet.com'];
    } else {
      baseUrl = STREAMING_BASE_URLS['iptv.homenet.com.pk'];
    }
    
    const segmentUrl = `${baseUrl}/v/${filename}`;
    
    console.log(`Fetching segment: ${segmentUrl}`);
    
    const response = await axios.get(segmentUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'video/mp4, application/octet-stream, */*',
        'Accept-Language': 'en-US,en;q=0.9',
        'Cache-Control': 'no-cache'
      },
      responseType: 'stream',
      timeout: 15000
    });

    // Set appropriate headers for video segments
    const contentType = filename.endsWith('.ts') ? 'video/mp2t' : 'video/mp4';
    res.set({
      'Content-Type': contentType,
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET',
      'Access-Control-Allow-Headers': 'Range',
      'Cache-Control': 'public, max-age=3600',
      'Accept-Ranges': 'bytes'
    });

    // Handle range requests for video segments
    const range = req.headers.range;
    if (range) {
      const contentLength = response.headers['content-length'];
      if (contentLength) {
        res.set({
          'Content-Length': contentLength,
          'Content-Range': `bytes ${range}/${contentLength}`
        });
        res.status(206);
      }
    }

    // Pipe the response
    response.data.pipe(res);
    
  } catch (error) {
    console.error('Error fetching segment:', error.message);
    res.status(500).json({ 
      error: 'Failed to fetch segment',
      message: error.message 
    });
  }
});

// API endpoint to get channels data
app.get('/api/channels', (req, res) => {
  try {
    const channelsData = loadChannelsData();
    res.json(channelsData);
  } catch (error) {
    console.error('Error fetching channels:', error);
    res.status(500).json({ error: 'Failed to load channels data' });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    message: 'Video proxy server is running'
  });
});

// Serve the main HTML file
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({ 
    error: 'Internal server error',
    message: error.message 
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Video proxy server running on http://localhost:${PORT}`);
  console.log(`📺 Proxying streams from multiple sources`);
  console.log(`🔗 Access your video at: http://localhost:${PORT}`);
});
