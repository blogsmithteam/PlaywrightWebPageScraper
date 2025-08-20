# Playwright Web Scraper API

A robust, full-stack web scraping service that extracts comprehensive metadata, content, and screenshots from any webpage using Playwright browser automation. Features a clean React frontend interface and a powerful REST API for programmatic access.

## 🚀 Features

### Core Scraping Capabilities
- **Comprehensive Metadata Extraction**: Title, description, Open Graph tags, Twitter cards
- **Advanced Publish Date Detection**: JSON-LD parsing, 18+ meta tag variations, and intelligent text pattern matching
- **Full-Page Screenshots**: High-quality PNG captures with base64 encoding
- **Clean Content Extraction**: Structured text content with proper formatting
- **AI-Powered Summarization**: Optional GPT-4o integration for content summarization

### Technical Features
- **Cross-Origin Support**: CORS-enabled for external integrations
- **Timeout Management**: Configurable request timeouts (5-30 seconds)
- **Error Handling**: Comprehensive error responses with detailed debugging
- **Type Safety**: Full TypeScript implementation with Zod validation
- **Modern Stack**: React 18, Express.js, and Playwright automation

## 🏗️ Architecture

### Frontend Stack
- **React 18** with TypeScript
- **Wouter** for lightweight client-side routing
- **TanStack Query** for server state management
- **shadcn/ui** components built on Radix UI
- **Tailwind CSS** for styling
- **React Hook Form** with Zod validation
- **Vite** for development and builds

### Backend Stack
- **Node.js** with Express.js framework
- **Playwright** for browser automation
- **TypeScript** with ES modules
- **Drizzle ORM** for database operations
- **PostgreSQL** database (Neon Database)
- **OpenAI GPT-4o** for content summarization
- **Zod** for request/response validation

### Browser Automation
- **Chromium** browser instance for reliable rendering
- **Wait strategies** for dynamic content loading
- **Element-specific** and full-page screenshot capture
- **Configurable timeouts** for different page types

## 🚦 Getting Started

### Prerequisites
- Node.js 18+ 
- PostgreSQL database
- OpenAI API key (optional, for summarization)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd playwright-scraper-api
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   # Required
   DATABASE_URL=postgresql://username:password@hostname:port/database

   # Optional (for AI summarization)
   OPENAI_API_KEY=your_openai_api_key_here
   ```

4. **Run database migrations**
   ```bash
   npm run db:migrate
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

The application will be available at `http://localhost:5000`

## 📖 API Documentation

### POST /api/scrape

Extract comprehensive data from any webpage.

#### Request Body
```json
{
  "url": "https://example.com",
  "timeout": 15,
  "fullPage": true,
  "includeImages": true,
  "summarizeContent": false
}
```

#### Parameters
- `url` (required): The webpage URL to scrape
- `timeout` (optional): Request timeout in seconds (5-30, default: 15)
- `fullPage` (optional): Capture full-page screenshot (default: true)
- `includeImages` (optional): Include images in response (default: true)
- `summarizeContent` (optional): Generate AI summary (requires OpenAI API key)

#### Response
```json
{
  "success": true,
  "data": {
    "url": "https://example.com",
    "title": "Page Title",
    "description": "Meta description",
    "publishDate": "2025-06-13T12:00:00.000Z",
    "content": "Extracted page content...",
    "screenshot": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",
    "images": ["image1.jpg", "image2.png"],
    "openGraph": {
      "title": "OG Title",
      "description": "OG Description",
      "image": "og-image.jpg"
    },
    "twitter": {
      "card": "summary_large_image",
      "title": "Twitter Title"
    },
    "summary": "AI-generated summary (if enabled)"
  }
}
```

### Example Usage

#### cURL
```bash
curl -X POST http://localhost:5000/api/scrape \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://example.com",
    "timeout": 15,
    "summarizeContent": true
  }'
```

#### JavaScript/Node.js
```javascript
const response = await fetch('http://localhost:5000/api/scrape', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    url: 'https://example.com',
    timeout: 15,
    summarizeContent: true
  })
});

const data = await response.json();
console.log(data);
```

#### Python
```python
import requests

response = requests.post('http://localhost:5000/api/scrape', json={
    'url': 'https://example.com',
    'timeout': 15,
    'summarizeContent': True
})

data = response.json()
print(data)
```

## 🎯 Use Cases

### Content Management
- **Blog Post Previews**: Extract titles, descriptions, and images for link previews
- **Social Media Cards**: Generate rich previews for social sharing
- **Content Curation**: Automatically extract and summarize articles

### SEO & Analytics
- **Competitor Analysis**: Extract metadata and content from competitor sites
- **Content Auditing**: Analyze page structure and SEO elements
- **Publish Date Tracking**: Track when content was published or updated

### Development & Integration
- **External Tool Integration**: Use with Lovable, Bubble, or other no-code platforms
- **API Workflows**: Integrate into existing automation pipelines
- **Data Collection**: Gather structured data from multiple sources

## 🔧 Configuration

### Environment Variables
- `DATABASE_URL`: PostgreSQL connection string
- `OPENAI_API_KEY`: OpenAI API key for summarization (optional)
- `NODE_ENV`: Environment mode (development/production)

### Browser Configuration
The scraper uses system Chromium with optimized settings:
- Headless mode for performance
- Disabled images/CSS for faster loading (when not needed)
- Custom user agent for better compatibility
- Automatic viewport sizing

## 🛠️ Development

### Project Structure
```
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/    # UI components
│   │   ├── pages/        # Route pages
│   │   └── lib/          # Utilities
├── server/                # Express backend
│   ├── services/         # Business logic
│   │   ├── scraper.ts   # Playwright scraping service
│   │   └── openai.ts    # AI summarization
│   ├── routes.ts        # API routes
│   └── index.ts         # Server entry
├── shared/               # Shared types/schemas
└── package.json         # Dependencies
```

### Available Scripts
- `npm run dev`: Start development server
- `npm run build`: Build for production
- `npm run db:generate`: Generate database migrations
- `npm run db:migrate`: Run database migrations

### Adding New Features
1. Update schemas in `shared/schema.ts`
2. Implement backend logic in `server/services/`
3. Add API routes in `server/routes.ts`
4. Create frontend components in `client/src/components/`

## 🚀 Deployment

### Production Build
```bash
npm run build
```

### Environment Setup
- Configure `DATABASE_URL` for production database
- Set `OPENAI_API_KEY` for AI features
- Ensure Chromium is available in production environment

### Replit Deployment
This project is optimized for Replit deployment:
- Automatic dependency installation
- Built-in Chromium browser support
- Environment variable management
- Autoscale deployment ready

## 📊 Performance

### Typical Response Times
- Simple pages: 1-3 seconds
- Complex pages: 3-8 seconds
- Large images: +2-5 seconds
- AI summarization: +3-10 seconds

### Optimization Features
- Configurable timeouts
- Selective image loading
- Efficient screenshot compression
- Connection pooling for database

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For issues and questions:
1. Check the existing issues
2. Create a new issue with detailed information
3. Include error logs and reproduction steps

---

Built with ❤️ using Playwright, React, and modern web technologies.