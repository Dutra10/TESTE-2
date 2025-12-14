# Agendei - Barbershop Management System

## Overview

Agendei is a multi-tenant SaaS platform for barbershop management. The system allows barbershop owners (barbers) to manage their business including appointments, services, expenses, and settings. Clients can book appointments through public booking pages unique to each barbershop.

The application follows a monorepo structure with a React frontend, Express backend, and PostgreSQL database. It implements tenant isolation where each barbershop's data is separated using `barbershopId` foreign keys throughout the database schema.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: Zustand with persistence middleware for local state
- **Server State**: TanStack React Query for API data fetching and caching
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS v4 with CSS variables for theming
- **Build Tool**: Vite with custom plugins for Replit integration

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **API Design**: RESTful endpoints under `/api/*` prefix
- **Real-time**: WebSocket server for live appointment notifications (`/ws/agenda`)
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Session Management**: Express sessions (prepared for connect-pg-simple)

### Multi-Tenant Data Isolation
The system implements barbershop-level tenant isolation:
- All major tables include a `barbershopId` column
- Every database query must filter by `barbershopId`
- When creating records, the current user's `barbershopId` is automatically associated
- Critical tables: `services`, `appointments` (and planned: `barbers`, `customers`)

### Authentication Flow
- Two user types: Barber (shop owner) and Client
- Barber registration automatically creates their barbershop with a unique slug
- Clients access booking pages via public URLs: `/barbearia/:slug/agendar`
- Barbers access admin dashboard at `/barber/*` routes

### Key Design Patterns
- **Path Aliases**: `@/*` for client source, `@shared/*` for shared code, `@assets` for static assets
- **Schema Validation**: Zod schemas generated from Drizzle tables using drizzle-zod
- **Component Architecture**: Compound components pattern from shadcn/ui
- **Dark Theme Default**: Barbershop-themed dark UI with amber/gold accents

## External Dependencies

### Database
- **PostgreSQL** via Neon Serverless (`@neondatabase/serverless`)
- **ORM**: Drizzle ORM with drizzle-kit for migrations
- Schema defined in `shared/schema.ts`
- Database connection configured via `DATABASE_URL` environment variable

### UI Framework
- **Radix UI**: Complete primitive component set for accessibility
- **Tailwind CSS**: Utility-first styling with custom theme configuration
- **Lucide Icons**: Icon library
- **date-fns**: Date manipulation and formatting

### Build & Development
- **Vite**: Frontend build tool with HMR
- **esbuild**: Server bundling for production
- **TypeScript**: Full type safety across frontend and backend

### Replit-Specific Integrations
- `@replit/vite-plugin-runtime-error-modal`: Error overlay in development
- `@replit/vite-plugin-cartographer`: Development tooling
- `@replit/vite-plugin-dev-banner`: Development environment indicator
- Custom `vite-plugin-meta-images`: OpenGraph image URL resolution for deployments