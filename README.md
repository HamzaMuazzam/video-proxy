# HLS Video Stream Proxy

A Node.js proxy server that bypasses CORS issues for HLS (HTTP Live Streaming) video content, allowing you to stream HLS videos locally without browser restrictions.

## 🚀 Features

- **CORS Bypass**: Automatically handles CORS issues for HLS streams
- **HLS Support**: Full support for .m3u8 playlists and .m4s segments
- **Modern UI**: Beautiful, responsive web interface
- **Cross-browser**: Works with HLS.js for Chrome/Firefox and native HLS for Safari
- **Error Handling**: Comprehensive error handling and logging
- **Range Requests**: Supports HTTP range requests for video segments

## 📋 Prerequisites

- Node.js (version 14 or higher)
- npm (comes with Node.js)

## 🛠️ Installation

1. **Clone or download this project**
   ```bash
   cd /Users/hamzamuazzam/Desktop/video-proxy
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

## 🎯 Usage

1. **Start the proxy server**
   ```bash
   npm start
   ```
   
   Or for development with auto-restart:
   ```bash
   npm run dev
   ```

2. **Open your browser**
   Navigate to: `http://localhost:3000`

3. **Enter your HLS stream URL**
   - The default URL is already set to your stream: `https://iptv.homenet.com.pk/v/QCZ86p6-0oo_0.m3u8`
   - Click "Load Stream" to start playing

## 🔧 How It Works

The proxy server works by:

1. **Intercepting HLS requests**: When you request a .m3u8 playlist, the server fetches it from the original source
2. **Modifying playlist URLs**: It rewrites segment URLs in the playlist to point to the proxy server
3. **Proxying segments**: When the browser requests .m4s segments, the server fetches them and serves them with proper CORS headers
4. **Handling CORS**: All responses include the necessary CORS headers to allow cross-origin requests

## 📁 Project Structure

```
video-proxy/
├── server.js          # Main proxy server
├── package.json       # Dependencies and scripts
├── public/
│   └── index.html     # Web interface
└── README.md          # This file
```

## 🌐 API Endpoints

- `GET /` - Serves the web interface
- `GET /proxy/playlist/:filename` - Proxies HLS playlist files (.m3u8)
- `GET /proxy/segment/:filename` - Proxies video segment files (.m4s)
- `GET /health` - Health check endpoint

## ⚙️ Configuration

You can modify the streaming server URL in `server.js`:

```javascript
const STREAMING_BASE_URL = 'https://iptv.homenet.com.pk';
```

## 🐛 Troubleshooting

### Common Issues

1. **Stream not loading**
   - Check if the original stream URL is accessible
   - Verify the URL ends with `.m3u8`
   - Check browser console for errors

2. **CORS errors still appearing**
   - Make sure you're accessing the video through the proxy (localhost:3000)
   - Don't try to access the original URL directly

3. **Video plays but is choppy**
   - Check your internet connection
   - The proxy adds some latency, this is normal

### Debug Mode

To enable debug logging, modify the HLS.js configuration in `index.html`:

```javascript
hls = new Hls({
    debug: true,  // Enable debug logging
    // ... other options
});
```

## 🔒 Security Notes

- This proxy is designed for development and local use
- It doesn't implement authentication or rate limiting
- Don't expose this server to the public internet without proper security measures

## 📝 License

MIT License - feel free to use and modify as needed.

## 🤝 Contributing

Feel free to submit issues and enhancement requests!

---

**Happy Streaming! 🎥**
