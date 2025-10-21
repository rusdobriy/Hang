 # GroupCal - Social Calendar Coordination

A web application that helps friend groups find mutual free time by integrating with Google Calendar. Create groups, sync calendars, and discover when everyone is available to hang out.

## 🎯 Features

- **Google Calendar Integration**: Sync with your existing Google Calendar
- **Group Management**: Create and manage friend groups
- **Smart Free Time Detection**: Find when all group members are available
- **Social Scheduling**: Suggest optimal times for group activities
- **Real-time Updates**: Calendar changes are reflected instantly
- **Mobile Responsive**: Works on all devices

## 🏗️ Architecture

- **Frontend**: Next.js 14 with TypeScript, Tailwind CSS
- **Backend**: Node.js with Express
- **Database**: MongoDB
- **Authentication**: Google OAuth 2.0
- **Calendar API**: Google Calendar API

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ installed
- MongoDB running locally or MongoDB Atlas account
- Google Cloud Console project with Calendar API enabled

### 1. Clone and Setup

```bash
cd E:\Projects\calendar-webapp

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Environment Configuration

#### Backend (.env)
Copy `backend/.env.example` to `backend/.env` and fill in:

```bash
# Server Configuration
PORT=5000
NODE_ENV=development

# Frontend URL
FRONTEND_URL=http://localhost:3000

# Database
MONGODB_URI=mongodb://localhost:27017/groupcal

# Session Secret (generate a strong secret)
SESSION_SECRET=your-super-secret-session-key

# Google OAuth Credentials
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_REDIRECT_URI=http://localhost:5000/api/auth/google/callback
```

#### Frontend (.env.local)
Copy `frontend/.env.local.example` to `frontend/.env.local`:

```bash
# Backend API URL
NEXT_PUBLIC_BACKEND_URL=http://localhost:5000

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-nextauth-secret
```

### 3. Google Cloud Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable **Google Calendar API**
4. Go to **Credentials** → **Create Credentials** → **OAuth 2.0 Client ID**
5. Configure OAuth consent screen
6. Add authorized redirect URIs:
   - `http://localhost:5000/api/auth/google/callback`
7. Copy Client ID and Secret to your .env files

### 4. Database Setup

#### Option A: Local MongoDB
```bash
# Install MongoDB locally and start the service
# Default connection: mongodb://localhost:27017/groupcal
```

#### Option B: MongoDB Atlas
1. Create free account at [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Create a cluster
3. Get connection string and add to MONGODB_URI

### 5. Run the Application

#### Start Backend (Terminal 1)
```bash
cd backend
npm run dev
# Server runs on http://localhost:5000
```

#### Start Frontend (Terminal 2)
```bash
cd frontend
npm run dev
# Frontend runs on http://localhost:3000
```

### 6. First Time Setup

1. Open http://localhost:3000
2. Click "Continue with Google" to authenticate
3. Grant calendar permissions
4. Start creating groups and inviting friends!

## 📁 Project Structure

```
calendar-webapp/
├── backend/                 # Express.js backend
│   ├── models/             # MongoDB schemas
│   ├── routes/             # API routes
│   ├── middleware/         # Custom middleware
│   ├── server.js           # Main server file
│   └── package.json
├── frontend/               # Next.js frontend
│   ├── app/               # App Router pages
│   ├── components/        # React components
│   ├── lib/              # Utilities
│   └── package.json
├── README.md
└── .gitignore
```

## 🔧 Development

### Backend API Endpoints

- `GET /api/health` - Health check
- `GET /api/auth/google` - Start Google OAuth
- `GET /api/auth/google/callback` - OAuth callback
- `GET /api/auth/user` - Get current user
- `POST /api/auth/logout` - Logout user
- `GET /api/calendar/events` - Get user's calendar events
- `GET /api/calendar/group/:groupId/availability` - Get group availability

### Key Components

- `app/page.tsx` - Landing page with authentication
- `app/dashboard/page.tsx` - Main dashboard
- `components/CalendarView.tsx` - Calendar visualization
- `components/GroupSelector.tsx` - Group selection sidebar

## 🎨 Design Philosophy

The app focuses on **simplicity** and **automatic coordination**:
- No manual scheduling back-and-forth
- Visual calendar shows everyone's availability
- Smart suggestions for optimal meeting times
- Clean, intuitive interface inspired by modern calendar apps

## 🚀 Deployment

### Backend Deployment (Heroku/Railway/etc.)
1. Set production environment variables
2. Use production MongoDB instance
3. Update CORS settings for production frontend URL

### Frontend Deployment (Vercel/Netlify)
1. Connect your GitHub repository
2. Set environment variables in deployment platform
3. Update backend CORS settings for production domain

## 📱 Usage Guide

### Creating Your First Group
1. Sign in with Google
2. Click "Create Group"
3. Name your group and add description
4. Share invite code with friends

### Finding Free Time
1. Select a group from sidebar
2. View color-coded calendar showing:
   - **Green dashed boxes**: Everyone is free
   - **Colored blocks**: Individual events
   - **Gray areas**: Open schedule
3. Click "Request Event" for suggested free times

### Managing Groups
- View all your groups in the sidebar
- See member count and avatars
- Switch between groups to see different calendars

## 🔐 Privacy & Security

- OAuth 2.0 secure authentication
- Calendar data processed in real-time, not stored
- User consent required for calendar access
- Groups are private to members only

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

If you encounter any issues:
1. Check that MongoDB is running
2. Verify Google OAuth credentials are correct
3. Ensure both frontend and backend are running
4. Check browser console for errors

For additional help, create an issue in the GitHub repository.