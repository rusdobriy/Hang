# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

GroupCal is a social calendar coordination web application that helps friend groups find mutual free time by integrating with Google Calendar. The application allows users to create groups, sync calendars, and discover when everyone is available to hang out.

## Architecture

- **Frontend**: Next.js 14 with TypeScript, Tailwind CSS, App Router
- **Backend**: Node.js with Express, Passport.js for OAuth
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: Google OAuth 2.0 with calendar permissions
- **API Integration**: Google Calendar API for real-time calendar data

## Development Commands

### Backend (Express Server)
```bash
cd backend
npm install           # Install dependencies
npm run dev          # Start development server with nodemon (port 5000)
npm start            # Start production server
npm test             # Run Jest tests
```

### Frontend (Next.js)
```bash
cd frontend
npm install          # Install dependencies
npm run dev          # Start development server (port 3000)
npm run build        # Build for production
npm start            # Start production server
npm run lint         # Run ESLint
```

## Key Architecture Components

### Backend Structure
- `server.js` - Main Express server with middleware setup, CORS, sessions
- `models/User.js` - User schema with Google OAuth data and calendar tokens
- `models/Group.js` - Group schema with members, admin, and invite codes
- `routes/auth.js` - Google OAuth authentication flow with Passport.js
- `routes/calendar.js` - Calendar API integration and group availability logic

### Frontend Structure  
- `app/page.tsx` - Landing page with Google authentication
- `app/dashboard/page.tsx` - Main dashboard with group selection and calendar view
- `components/CalendarView.tsx` - Weekly calendar visualization with free time slots
- `components/GroupSelector.tsx` - Sidebar for group management and selection

### Authentication Flow
1. User clicks "Continue with Google" 
2. Redirected to Google OAuth with calendar.readonly scope
3. Callback creates/updates User model with access/refresh tokens
4. Session-based authentication for subsequent API calls
5. Tokens used for Google Calendar API requests

### Group Availability Algorithm
Located in `routes/calendar.js`:
1. Fetch calendar events for all group members
2. Create 2-hour time slots from 9 AM to 9 PM daily
3. Check for conflicts across all member calendars  
4. Return free slots where no member has conflicts
5. Frontend displays as green dashed boxes on calendar

## Environment Setup

### Required Environment Variables

**Backend (.env)**
- `MONGODB_URI` - MongoDB connection string
- `GOOGLE_CLIENT_ID` - Google OAuth client ID
- `GOOGLE_CLIENT_SECRET` - Google OAuth client secret
- `SESSION_SECRET` - Session encryption key
- `FRONTEND_URL` - Frontend URL for CORS (http://localhost:3000)

**Frontend (.env.local)**
- `NEXT_PUBLIC_BACKEND_URL` - Backend API URL (http://localhost:5000)
- `GOOGLE_CLIENT_ID` - Same as backend
- `NEXTAUTH_SECRET` - NextAuth.js encryption key

### Google Cloud Setup Requirements
- Google Cloud Console project
- Calendar API enabled
- OAuth 2.0 credentials configured
- Authorized redirect URI: `http://localhost:5000/api/auth/google/callback`

## Data Models

### User Model
- Google OAuth integration (googleId, email, name, picture)
- Calendar API tokens (accessToken, refreshToken)  
- Group memberships array (references to Group documents)

### Group Model
- Basic group info (name, description, admin)
- Members array (references to User documents)
- Unique invite code for joining groups

## Development Notes

### Running Both Services
Start backend and frontend simultaneously in separate terminals. Backend runs on port 5000, frontend on port 3000. Both must be running for full functionality.

### Calendar API Integration
The app uses Google Calendar API v3 with OAuth 2.0. Users must grant calendar.readonly permission. Tokens are stored in User model and refreshed automatically by Google's OAuth client.

### Group Coordination Logic
Core feature is finding mutual free time across group members' calendars. Algorithm fetches all members' events and identifies 2-hour slots where nobody is busy. Results displayed as visual free time indicators on the calendar.

### Authentication State
Session-based authentication with Passport.js. User authentication persists across requests. Frontend checks `/api/auth/user` endpoint to determine login status.