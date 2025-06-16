# Playwright Scraper API

## Overview

This is a full-stack web application that provides a web scraping service using Playwright. The system consists of a React frontend with a clean UI for inputting scraping parameters and displaying results, and an Express.js backend that handles the actual web scraping operations. The application is built with modern technologies including TypeScript, Tailwind CSS, and Drizzle ORM for database operations.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query) for server state management
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design system
- **Form Handling**: React Hook Form with Zod validation
- **Build Tool**: Vite for fast development and optimized production builds

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Web Scraping**: Playwright for browser automation and content extraction
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Validation**: Zod schemas for request/response validation
- **Development**: tsx for TypeScript execution in development

## Key Components

### Web Scraping Service
The core scraping functionality is implemented using Playwright, which provides:
- **Browser Automation**: Chromium browser instance for reliable page rendering
- **Screenshot Capture**: Full-page or element-specific screenshots with base64 encoding
- **Content Extraction**: Text content, metadata, and structural data extraction
- **AI Summarization**: Optional GPT-4o powered content summarization using OpenAI API
- **Configurable Options**: Timeout settings, selector waiting, image inclusion, and summary generation controls

### Database Schema
- **Users Table**: Basic user management with username/password authentication
- **Scraping Schemas**: Zod-based validation for scrape requests and responses
- **PostgreSQL Integration**: Using Neon Database with connection pooling

### API Endpoints
- **POST /api/scrape**: Main scraping endpoint with comprehensive validation
- **GET /api/health**: Health check endpoint for monitoring
- **Error Handling**: Structured error responses with proper HTTP status codes

## Data Flow

1. **User Input**: Frontend form captures scraping parameters (URL, timeout, selectors, options)
2. **Validation**: Client-side validation using Zod schemas before submission
3. **API Request**: TanStack Query manages the HTTP request to the backend
4. **Server Processing**: Express.js validates the request and initiates Playwright scraping
5. **Browser Automation**: Playwright navigates to the URL, captures content and screenshots
6. **Response Processing**: Structured data is returned including content, metadata, and images
7. **UI Updates**: Frontend displays results in organized tabs with copy/download functionality

## External Dependencies

### Core Dependencies
- **@playwright/test**: Browser automation and testing framework
- **@neondatabase/serverless**: PostgreSQL database connectivity
- **drizzle-orm**: Type-safe ORM for database operations
- **@tanstack/react-query**: Server state management
- **@radix-ui/***: Accessible UI component primitives
- **react-hook-form**: Form state management and validation
- **@hookform/resolvers**: Zod integration for form validation
- **openai**: GPT-4o integration for content summarization

### Development Tools
- **vite**: Build tool and development server
- **tsx**: TypeScript execution for development
- **esbuild**: Production build optimization
- **tailwindcss**: Utility-first CSS framework

## Deployment Strategy

### Development Environment
- **Local Development**: Vite dev server on port 5000 with hot module replacement
- **Database**: PostgreSQL instance (configured for Neon Database)
- **Process Management**: Concurrent frontend and backend development

### Production Build
- **Frontend**: Vite production build with optimized assets
- **Backend**: esbuild bundling for Node.js deployment
- **Database Migrations**: Drizzle Kit for schema management
- **Deployment Target**: Configured for autoscale deployment on Replit

### Configuration
- **Environment Variables**: DATABASE_URL for database connectivity
- **Build Commands**: Separate build processes for client and server
- **Static Assets**: Frontend builds to dist/public for serving

## Changelog

- June 16, 2025. Initial setup with Playwright scraper API
- June 16, 2025. Added OpenAI GPT-4o integration for content summarization
- June 16, 2025. Fixed scraper hanging issues and added comprehensive API documentation to frontend
- June 16, 2025. Enhanced publish date detection with JSON-LD parsing, 18+ meta tag variations, and text pattern matching - now successfully finding dates on most websites including Zapier

## User Preferences

Preferred communication style: Simple, everyday language.