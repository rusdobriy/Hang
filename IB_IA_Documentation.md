# IB Computer Science IA - Technical Documentation
## GroupCal: Social Calendar Coordination Web Application

---

## Table of Contents
1. [Project Overview](#1-project-overview)
2. [System Architecture](#2-system-architecture)
3. [Database Design](#3-database-design)
4. [Backend Implementation](#4-backend-implementation)
5. [Frontend Implementation](#5-frontend-implementation)
6. [Key Algorithms](#6-key-algorithms)
7. [Security & Authentication](#7-security--authentication)
8. [API Integration](#8-api-integration)
9. [Testing & Validation](#9-testing--validation)
10. [Technical Challenges & Solutions](#10-technical-challenges--solutions)

---

## 1. Project Overview

### 1.1 Purpose
GroupCal is a web application designed to solve the coordination problem faced by friend groups when scheduling social activities. The application integrates with Google Calendar to automatically identify mutual free time slots, eliminating manual back-and-forth scheduling communications.

### 1.2 Problem Statement
Traditional scheduling methods require extensive communication between group members to find suitable meeting times. This process is inefficient, time-consuming, and often results in scheduling conflicts.

### 1.3 Solution
An automated system that:
- Integrates with users' existing Google Calendar data
- Visualizes overlapping schedules across multiple users
- Identifies and highlights mutual free time slots
- Provides real-time calendar synchronization

### 1.4 Technology Stack
- **Frontend**: Next.js 14 (React framework), TypeScript, Tailwind CSS
- **Backend**: Node.js with Express.js
- **Database**: SQLite (using better-sqlite3)
- **Authentication**: Google OAuth 2.0 with Passport.js
- **External API**: Google Calendar API v3

---

## 2. System Architecture

### 2.1 Overall Architecture
The application follows a client-server architecture pattern with clear separation between frontend and backend concerns.

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                         │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  Next.js Frontend (React + TypeScript)               │  │
│  │  - User Interface Components                         │  │
│  │  - State Management                                  │  │
│  │  - API Communication                                 │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              ↕ HTTP/HTTPS
┌─────────────────────────────────────────────────────────────┐
│                      APPLICATION LAYER                      │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  Express.js Backend (Node.js)                        │  │
│  │  - RESTful API Endpoints                             │  │
│  │  - Authentication Middleware                         │  │
│  │  - Business Logic                                    │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              ↕
┌─────────────────────────────────────────────────────────────┐
│                       DATA LAYER                            │
│  ┌─────────────────┐          ┌─────────────────────────┐   │
│  │  SQLite DB      │          │  Google Calendar API    │   │
│  │  - Users        │          │  - Event Data           │   │
│  │  - Groups       │          │  - OAuth Tokens         │   │
│  │  - Members      │          └─────────────────────────┘   │
│  └─────────────────┘                                        │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 Design Patterns Used

#### 2.2.1 Model-View-Controller (MVC) Pattern
- **Models**: `User.js`, `Group.js` (data access and business logic)
- **Views**: React components in `frontend/components/`
- **Controllers**: Express route handlers in `backend/routes/`

#### 2.2.2 Middleware Pattern
The Express backend uses middleware functions for cross-cutting concerns:
- Authentication verification (`requireAuth`)
- Request parsing (JSON, URL-encoded)
- Session management
- CORS handling
- Security headers (Helmet.js)

---

## 3. Database Design

### 3.1 Entity-Relationship Diagram

```
┌─────────────────┐         ┌──────────────────┐
│     USERS       │         │     GROUPS       │
├─────────────────┤         ├──────────────────┤
│ id (PK)         │         │ id (PK)          │
│ google_id       │         │ name             │
│ email           │◄────┐   │ description      │
│ name            │     │   │ admin_id (FK)    │
│ picture         │     │   │ invite_code      │
│ access_token    │     │   │ created_at       │
│ refresh_token   │     │   │ updated_at       │
│ created_at      │     │   └──────────────────┘
│ updated_at      │     │            ▲
└─────────────────┘     └────────────┘
         ▲                           │
         │                           │
         │      ┌────────────────────┘
         │      │
         │      │
┌────────┴──────┴────────┐
│   GROUP_MEMBERS        │
│   (Junction Table)     │
├────────────────────────┤
│ group_id (PK, FK)      │
│ user_id (PK, FK)       │
│ joined_at              │
└────────────────────────┘
```

### 3.2 Table Definitions

#### 3.2.1 Users Table
```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    google_id TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    picture TEXT,
    access_token TEXT,
    refresh_token TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
)
```

**Purpose**: Stores user account information and OAuth credentials for Google Calendar access.

**Key Fields**:
- `google_id`: Unique identifier from Google OAuth
- `access_token`: Short-lived token for API requests (refreshed automatically)
- `refresh_token`: Long-lived token to obtain new access tokens

#### 3.2.2 Groups Table
```sql
CREATE TABLE groups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    admin_id INTEGER NOT NULL,
    invite_code TEXT UNIQUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE CASCADE
)
```

**Purpose**: Stores information about friend groups created by users.

**Key Fields**:
- `admin_id`: References the user who created/administers the group
- `invite_code`: Unique code for inviting new members (future feature)

#### 3.2.3 Group Members Junction Table
```sql
CREATE TABLE group_members (
    group_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (group_id, user_id),
    FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
)
```

**Purpose**: Implements many-to-many relationship between users and groups.

**Design Rationale**: 
- Users can belong to multiple groups
- Groups can have multiple members
- Composite primary key prevents duplicate memberships

### 3.3 Database Operations

The application uses a custom ORM-like pattern implemented in the Model classes:

```javascript
// Example from User.js
static findOne(query) {
    if (query.googleId) {
        const stmt = db.prepare('SELECT * FROM users WHERE google_id = ?');
        return stmt.get(query.googleId);
    }
    // ... additional query options
}
```

This pattern provides:
- **Type safety**: Prepared statements prevent SQL injection
- **Abstraction**: Models hide database implementation details
- **Reusability**: Common operations defined once

---

## 4. Backend Implementation

### 4.1 Server Configuration

The Express server (`backend/server.js`) configures essential middleware:

```javascript
// Security middleware
app.use(helmet());  // Sets security-related HTTP headers

// CORS configuration
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true  // Allow cookies for authentication
}));

// Session management
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        maxAge: 24 * 60 * 60 * 1000  // 24 hours
    }
}));
```

**Security Considerations**:
- `helmet()`: Protects against common web vulnerabilities
- CORS restriction: Only allows requests from authorized frontend
- Secure cookies: HTTPS-only in production
- Session expiration: Limits exposure time of compromised sessions

### 4.2 Authentication System

#### 4.2.1 Google OAuth 2.0 Flow

```javascript
// Simplified OAuth flow from routes/auth.js
router.get('/google', 
    passport.authenticate('google', { 
        scope: ['profile', 'email', 'https://www.googleapis.com/auth/calendar.readonly']
    })
);

router.get('/google/callback',
    passport.authenticate('google', { failureRedirect: '/login' }),
    (req, res) => {
        res.redirect(process.env.FRONTEND_URL);
    }
);
```

**OAuth Scopes Requested**:
- `profile`: User's basic profile information
- `email`: User's email address
- `calendar.readonly`: Read-only access to calendar data

#### 4.2.2 Authentication Middleware

```javascript
const requireAuth = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ message: 'Authentication required' });
    }
    next();
};
```

This middleware protects API endpoints by verifying user authentication before processing requests.

### 4.3 API Endpoints

#### 4.3.1 Calendar Routes (`/api/calendar`)

**GET `/api/calendar/events`**
- **Purpose**: Fetch authenticated user's calendar events
- **Authentication**: Required
- **Response**: Array of calendar events for the next 7 days

**Algorithm**:
1. Retrieve user from database
2. Verify access token exists
3. Attempt token refresh if needed
4. Query Google Calendar API
5. Transform event data to standardized format
6. Return events to client

```javascript
// Token refresh logic
try {
    const { credentials } = await oauth2Client.refreshAccessToken();
    oauth2Client.setCredentials(credentials);
    
    if (credentials.access_token) {
        User.update(user.id, {
            accessToken: credentials.access_token,
            refreshToken: credentials.refresh_token || user.refreshToken
        });
    }
} catch (refreshError) {
    console.log('Token refresh not needed or failed');
}
```

**GET `/api/calendar/group/:groupId/availability`**
- **Purpose**: Fetch all events from group members and identify free time slots
- **Authentication**: Required + Group membership verification
- **Response**: Combined events from all members with calculated free slots

**Key Algorithm** (detailed in section 6):
```javascript
// Iterates through each group member
for (const member of group.members) {
    if (member.accessToken) {
        // Fetch member's calendar events
        const response = await calendar.events.list({...});
        groupEvents.push(...memberEvents);
    }
}

// Find mutual free time
const freeSlots = findFreeTimeSlots(groupEvents, group.members.length);
```

#### 4.3.2 Group Routes (`/api/groups`)

**POST `/api/groups`**
- Creates new group with authenticated user as admin
- Automatically adds creator as first member

**POST `/api/groups/:groupId/invite`**
- Adds user to group by email address
- Validates user exists and isn't already a member

**DELETE `/api/groups/:groupId/members/:memberId`**
- Removes member from group (admin only)

### 4.4 Error Handling

Global error handling middleware:

```javascript
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ message: 'Something went wrong!' });
});
```

Route-specific error handling:
```javascript
try {
    // Operation logic
} catch (error) {
    console.error('Specific error:', error);
    res.status(500).json({ 
        message: 'User-friendly error message',
        error: error.message 
    });
}
```

---

## 5. Frontend Implementation

### 5.1 Component Architecture

The frontend uses React components with TypeScript for type safety:

```
app/
├── page.tsx                 (Landing/Authentication page)
├── dashboard/page.tsx       (Main application interface)
├── layout.tsx              (Root layout wrapper)
└── globals.css             (Global styles)

components/
├── CalendarView.tsx        (Calendar grid visualization)
├── GroupSelector.tsx       (Sidebar for group selection)
├── CreateGroupModal.tsx    (Group creation dialog)
└── UserMenu.tsx            (User profile menu)
```

### 5.2 Landing Page (`page.tsx`)

**Key Features**:
- Authentication state checking
- Google OAuth sign-in button
- Automatic redirect to dashboard for authenticated users

```javascript
useEffect(() => {
    checkAuthStatus()
}, [])

const checkAuthStatus = async () => {
    const response = await fetch(
        `${BACKEND_URL}/api/auth/user`, 
        { credentials: 'include' }
    );
    if (response.ok) {
        setIsAuthenticated(true);
    }
}
```

**Design Pattern**: useEffect hook for side effects (API calls) on component mount.

### 5.3 Calendar View Component

The `CalendarView.tsx` component is the most complex frontend element:

#### 5.3.1 Component Props (TypeScript Interfaces)

```typescript
interface Group {
    id: string;
    name: string;
    members: Array<{
        id: string;
        name: string;
        picture?: string;
    }>;
}

interface FreeSlot {
    start: string;
    end: string;
    duration: number;
}

interface CalendarViewProps {
    group: Group;
    freeSlots: FreeSlot[];
    events?: any[];
    loading: boolean;
}
```

#### 5.3.2 Calendar Grid Layout

The calendar displays:
- 7 columns (days of the week)
- 17 rows (7 AM - 11 PM)
- Time labels in left column
- Day headers in top row

**CSS Grid Implementation**:
```javascript
<div className="grid" style={{ 
    gap: '0px', 
    gridTemplateColumns: '60px repeat(7, 1fr)' 
}}>
```

#### 5.3.3 Event Positioning Algorithm

Events are positioned absolutely within their time slot cells:

```javascript
const getEventHeight = (event: any) => {
    const start = new Date(event.start);
    const end = new Date(event.end);
    const durationMinutes = (end.getTime() - start.getTime()) / (1000 * 60);
    return (durationMinutes / 60) * 48;  // 48px per hour
}

const getEventStartHour = (event: any) => {
    return new Date(event.start).getHours();
}
```

**Visual Representation**:
- Each hour cell is 48px tall
- Events positioned with pixel precision
- Top offset calculated for events starting mid-hour
- Events spanning multiple hours extend across cells

#### 5.3.4 Free Time Visualization

```javascript
const isFreeSlot = isWorkingHour && hasNoEvents;

<div style={{
    backgroundColor: isFreeSlot ? 'rgba(34, 197, 94, 0.15)' : 'white',
}}>
```

Free time slots (9 AM - 9 PM with no events) are highlighted in light green.

### 5.4 State Management

The application uses React's built-in state management:

```javascript
const [groups, setGroups] = useState([]);
const [selectedGroup, setSelectedGroup] = useState(null);
const [events, setEvents] = useState([]);
const [freeSlots, setFreeSlots] = useState([]);
const [loading, setLoading] = useState(true);
```

**State Flow**:
1. User selects group → `setSelectedGroup()`
2. Fetch group availability → API call
3. Update events and free slots → `setEvents()`, `setFreeSlots()`
4. Re-render calendar with new data

### 5.5 API Communication

Frontend uses fetch API with credentials for authenticated requests:

```javascript
const response = await fetch(
    `${BACKEND_URL}/api/calendar/group/${groupId}/availability`,
    { credentials: 'include' }  // Include session cookie
);
const data = await response.json();
```

---

## 6. Key Algorithms

### 6.1 Free Time Slot Detection Algorithm

**Location**: `backend/routes/calendar.js` - `findFreeTimeSlots()`

**Purpose**: Identify time periods when all group members are available.

**Input**: 
- `events`: Array of all group members' calendar events
- `memberCount`: Number of people in the group

**Output**: Array of free time slots with start time, end time, and duration

**Algorithm Pseudocode**:
```
FUNCTION findFreeTimeSlots(events, memberCount):
    freeSlots = []
    now = current date/time
    endOfWeek = now + 7 days
    
    FOR each day FROM now TO endOfWeek:
        dayStart = day at 9:00 AM
        dayEnd = day at 9:00 PM
        
        FOR each 2-hour slot FROM 9 AM TO 7 PM:
            slotStart = slot beginning time
            slotEnd = slot ending time
            
            conflicts = FILTER events WHERE:
                event.start < slotEnd AND
                event.end > slotStart
            
            IF conflicts.length == 0:
                ADD slot to freeSlots
            END IF
        END FOR
    END FOR
    
    RETURN freeSlots
END FUNCTION
```

**Implementation**:
```javascript
function findFreeTimeSlots(events, memberCount) {
    const freeSlots = [];
    const now = new Date();
    const endOfWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    for (let d = new Date(now); d < endOfWeek; d.setDate(d.getDate() + 1)) {
        for (let hour = 9; hour < 19; hour += 2) {
            const slotStart = new Date(
                d.getFullYear(), d.getMonth(), d.getDate(), hour, 0, 0
            );
            const slotEnd = new Date(
                d.getFullYear(), d.getMonth(), d.getDate(), hour + 2, 0, 0
            );
            
            const conflicts = events.filter(event => {
                const eventStart = new Date(event.start);
                const eventEnd = new Date(event.end);
                return (eventStart < slotEnd && eventEnd > slotStart);
            });
            
            if (conflicts.length === 0) {
                freeSlots.push({
                    start: slotStart.toISOString(),
                    end: slotEnd.toISOString(),
                    duration: 120
                });
            }
        }
    }
    
    return freeSlots;
}
```

**Time Complexity**: O(D × H × E)
- D = number of days (7)
- H = number of time slots per day (5 two-hour slots)
- E = total number of events across all members

**Space Complexity**: O(F) where F = number of free slots found

**Optimization Opportunities**:
1. Sort events by start time for early termination
2. Use binary search for conflict detection
3. Implement sliding window for larger time ranges

### 6.2 Event Overlap Detection Algorithm

**Location**: `frontend/components/CalendarView.tsx` - `getEventsForCell()`

**Purpose**: Determine which events occur during a specific calendar cell's time period.

**Algorithm**:
```javascript
const getEventsForCell = (day: Date, hour: number) => {
    const dayEvents = getEventsForDay(day);
    return dayEvents.filter(event => {
        const eventStart = new Date(event.start);
        const eventEnd = new Date(event.end);
        
        const cellStart = new Date(
            day.getFullYear(), day.getMonth(), day.getDate(), hour
        );
        const cellEnd = new Date(
            day.getFullYear(), day.getMonth(), day.getDate(), hour + 1
        );
        
        return eventStart < cellEnd && eventEnd > cellStart;
    });
}
```

**Logic Explanation**:
An event overlaps with a cell if:
- Event starts before cell ends: `eventStart < cellEnd`
- Event ends after cell starts: `eventEnd > cellStart`

**Visual Example**:
```
Cell:    |-----[9:00 AM - 10:00 AM]-----|

Case 1 (Overlap):
Event:      |---[9:30 AM - 10:30 AM]---|
            ✓ Starts before 10 AM AND ends after 9 AM

Case 2 (No Overlap):
Event:                                  |---[11:00 AM - 12:00 PM]---|
                                        ✗ Starts after cell ends

Case 3 (Overlap):
Event: |---[8:30 AM - 9:30 AM]---|
       ✓ Starts before 10 AM AND ends after 9 AM
```

### 6.3 Member Color Assignment Algorithm

**Purpose**: Assign consistent colors to group members for visual identification.

```javascript
const memberColors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8',
    '#F7DC6F', '#BB8FCE', '#85C1E2', '#F8B88B', '#A9DFBF'
];

function getMemberColor(userId: string, index: number): string {
    const hash = userId.charCodeAt(0) + userId.charCodeAt(userId.length - 1);
    return memberColors[(hash + index) % memberColors.length];
}
```

**Design Rationale**:
- Hash based on user ID ensures consistency
- Modulo operation wraps to available colors
- Index parameter allows variation if needed

---

## 7. Security & Authentication

### 7.1 OAuth 2.0 Security

**Authorization Flow**:
1. User initiates login → Redirected to Google
2. User grants permissions → Google redirects back with auth code
3. Backend exchanges code for tokens → Tokens stored securely
4. Subsequent requests use access token → API calls authenticated

**Token Management**:
- **Access Token**: Short-lived (1 hour), used for API requests
- **Refresh Token**: Long-lived, used to obtain new access tokens
- Automatic refresh before token expiration

### 7.2 Session Management

```javascript
app.use(session({
    secret: process.env.SESSION_SECRET,  // Strong secret key
    resave: false,                       // Don't save unchanged sessions
    saveUninitialized: false,            // Don't create empty sessions
    cookie: {
        secure: process.env.NODE_ENV === 'production',  // HTTPS only in prod
        maxAge: 24 * 60 * 60 * 1000      // 24-hour expiration
    }
}));
```

### 7.3 Data Protection

**Sensitive Data Handling**:
- OAuth tokens stored in database (encrypted at rest in production)
- Calendar data NOT stored permanently
- Real-time fetching ensures data freshness and minimal storage

**CORS Configuration**:
```javascript
app.use(cors({
    origin: process.env.FRONTEND_URL,  // Whitelist specific origin
    credentials: true                  // Allow cookies
}));
```

### 7.4 Input Validation

**Email Normalization**:
```javascript
const normalizedEmail = String(email).toLowerCase().trim();
```

**Parameter Validation**:
```javascript
if (!name) {
    return res.status(400).json({ message: 'Group name is required' });
}
```

### 7.5 SQL Injection Prevention

**Prepared Statements** (parameterized queries):
```javascript
const stmt = db.prepare('SELECT * FROM users WHERE google_id = ?');
const user = stmt.get(query.googleId);
```

This prevents SQL injection by treating user input as data, not code.

---

## 8. API Integration

### 8.1 Google Calendar API

**API Version**: v3

**Key Operations**:

#### 8.1.1 List Events
```javascript
const response = await calendar.events.list({
    calendarId: 'primary',
    timeMin: startOfToday.toISOString(),
    timeMax: weekFromNow.toISOString(),
    maxResults: 100,
    singleEvents: true,      // Expand recurring events
    orderBy: 'startTime',
});
```

**Parameters Explained**:
- `calendarId: 'primary'`: User's main calendar
- `timeMin/timeMax`: Date range for events
- `singleEvents: true`: Convert recurring events to individual instances
- `orderBy: 'startTime'`: Sort chronologically

#### 8.1.2 Event Data Structure

**Raw Google Calendar Event**:
```json
{
    "id": "event123",
    "summary": "Team Meeting",
    "start": {
        "dateTime": "2025-11-10T14:00:00-05:00",
        "timeZone": "America/New_York"
    },
    "end": {
        "dateTime": "2025-11-10T15:00:00-05:00",
        "timeZone": "America/New_York"
    },
    "description": "Quarterly planning meeting"
}
```

**Transformed Application Event**:
```javascript
{
    id: event.id,
    title: event.summary || 'Untitled',
    start: event.start.dateTime || event.start.date,
    end: event.end.dateTime || event.end.date,
    description: event.description
}
```

### 8.2 Rate Limiting Considerations

Google Calendar API has quota limits:
- **Queries per day**: 1,000,000
- **Queries per user per second**: 10

**Application Strategies**:
- Batch requests when possible
- Cache results temporarily (future enhancement)
- Implement exponential backoff for retries

### 8.3 Error Handling

```javascript
try {
    const response = await calendar.events.list({...});
} catch (error) {
    if (error.code === 401) {
        // Token expired - attempt refresh
    } else if (error.code === 403) {
        // Permission denied
    } else {
        // Other errors
    }
}
```

---

## 9. Testing & Validation

### 9.1 Authentication Testing

**Test Cases**:
1. Successful Google OAuth login
2. Session persistence across page reloads
3. Logout functionality
4. Unauthorized API access rejection

**Manual Testing Procedure**:
```
1. Navigate to http://localhost:3000
2. Click "Continue with Google"
3. Grant calendar permissions
4. Verify redirect to dashboard
5. Refresh page - confirm still authenticated
6. Logout - verify redirect to landing page
```

### 9.2 Calendar Data Validation

**Test Scenarios**:
1. Events display at correct times
2. Multi-day events handled properly
3. All-day events displayed correctly
4. Time zone conversion accuracy

**Validation Method**:
```javascript
console.log('Fetching events from:', startOfToday.toISOString());
console.log('Google Calendar API returned', response.data.items?.length);
response.data.items.forEach((event, idx) => {
    console.log(`Event ${idx + 1}:`, {
        summary: event.summary,
        start: event.start,
        end: event.end
    });
});
```

### 9.3 Group Management Testing

**Test Cases**:
1. Create group with valid name
2. Create group with empty name (should fail)
3. Add member by email
4. Add non-existent email (should fail)
5. Add duplicate member (should fail)
6. Remove member (admin only)
7. Delete group

### 9.4 Free Time Slot Algorithm Validation

**Test Data**:
```javascript
// Two users with different schedules
User 1 events: [
    { start: '2025-11-10T09:00:00', end: '2025-11-10T10:00:00' },
    { start: '2025-11-10T14:00:00', end: '2025-11-10T16:00:00' }
]

User 2 events: [
    { start: '2025-11-10T11:00:00', end: '2025-11-10T12:00:00' }
]

Expected free slots:
- 10:00 AM - 12:00 PM (neither busy)
- 4:00 PM - 6:00 PM (neither busy)
```

### 9.5 Database Integrity Testing

**Foreign Key Constraints**:
```sql
-- Test cascade deletion
DELETE FROM users WHERE id = 1;
-- Verify associated groups and memberships also deleted
```

**Unique Constraints**:
```javascript
// Attempt to create duplicate user
User.create({ googleId: 'existing_id', email: 'test@test.com' });
// Should fail with unique constraint violation
```

---

## 10. Technical Challenges & Solutions

### 10.1 Challenge: Token Refresh Management

**Problem**: Google OAuth access tokens expire after 1 hour, causing API requests to fail.

**Solution**: Automatic token refresh before each API call:
```javascript
try {
    const { credentials } = await oauth2Client.refreshAccessToken();
    oauth2Client.setCredentials(credentials);
    
    if (credentials.access_token) {
        User.update(user.id, {
            accessToken: credentials.access_token,
            refreshToken: credentials.refresh_token || user.refreshToken
        });
    }
} catch (refreshError) {
    console.log('Token refresh not needed or failed');
}
```

**Impact**: Ensures uninterrupted service without user re-authentication.

### 10.2 Challenge: Cross-Origin Resource Sharing (CORS)

**Problem**: Browser blocks frontend requests to backend due to different origins (localhost:3000 vs localhost:5000).

**Solution**: Configure CORS middleware with credentials support:
```javascript
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true  // Allow cookies for session management
}));
```

**Frontend Configuration**:
```javascript
fetch(url, { credentials: 'include' })  // Include cookies in requests
```

### 10.3 Challenge: Event Positioning in Calendar Grid

**Problem**: Events with arbitrary start times and durations need precise positioning within hour cells.

**Solution**: Calculate pixel-perfect positioning:
```javascript
// Calculate offset from top of cell for mid-hour starts
const startMinutes = startTime.getMinutes();
const topOffset = (startMinutes / 60) * 48;  // 48px per hour

// Calculate exact height based on duration
const durationMinutes = (endTime - startTime) / (1000 * 60);
const height = (durationMinutes / 60) * 48;

// Apply absolute positioning
<div style={{
    position: 'absolute',
    top: `${topOffset}px`,
    height: `${height}px`,
}}>
```

### 10.4 Challenge: Efficient Group Availability Calculation

**Problem**: Fetching calendar data for multiple users sequentially is slow.

**Current Implementation**: Sequential iteration
```javascript
for (const member of group.members) {
    const response = await calendar.events.list({...});
    groupEvents.push(...memberEvents);
}
```

**Future Optimization**: Parallel requests with Promise.all()
```javascript
const eventPromises = group.members.map(member => 
    fetchMemberEvents(member)
);
const results = await Promise.all(eventPromises);
```

**Expected Improvement**: 
- Current: N × API_LATENCY
- Optimized: MAX(API_LATENCY)
- For 5 members with 200ms latency: 1000ms → 200ms

### 10.5 Challenge: Database Model Compatibility

**Problem**: Migrating from MongoDB-style API to SQLite required maintaining compatibility.

**Solution**: Created model classes that mimic MongoDB methods:
```javascript
// MongoDB-style API
Group.find({ members: userId })
Group.findById(id)
group.populate('members')

// Implemented using SQLite
static find(query) {
    if (query.members) {
        const stmt = db.prepare(`
            SELECT DISTINCT g.* FROM groups g
            INNER JOIN group_members gm ON g.id = gm.group_id
            WHERE gm.user_id = ?
        `);
        return stmt.all(query.members);
    }
}
```

---

## Appendices

### Appendix A: Environment Variables

**Backend (.env)**:
```
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
MONGODB_URI=not_used_anymore
SESSION_SECRET=your-secret-key
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_REDIRECT_URI=http://localhost:5000/api/auth/google/callback
```

**Frontend (.env.local)**:
```
NEXT_PUBLIC_BACKEND_URL=http://localhost:5000
```

### Appendix B: File Structure Summary

```
calendar-webapp/
├── backend/
│   ├── db/
│   │   ├── database.js         # SQLite initialization
│   │   └── calendar.db         # SQLite database file
│   ├── models/
│   │   ├── User.js             # User model
│   │   └── Group.js            # Group model
│   ├── routes/
│   │   ├── auth.js             # Authentication endpoints
│   │   ├── calendar.js         # Calendar API endpoints
│   │   └── groups.js           # Group management endpoints
│   ├── server.js               # Express server entry point
│   └── package.json
├── frontend/
│   ├── app/
│   │   ├── page.tsx            # Landing page
│   │   ├── dashboard/
│   │   │   └── page.tsx        # Main dashboard
│   │   ├── layout.tsx          # Root layout
│   │   └── globals.css         # Global styles
│   ├── components/
│   │   ├── CalendarView.tsx    # Calendar grid component
│   │   ├── GroupSelector.tsx   # Group sidebar
│   │   ├── CreateGroupModal.tsx
│   │   └── UserMenu.tsx
│   ├── next.config.js
│   ├── tailwind.config.js
│   └── package.json
├── README.md
└── start-dev.ps1               # Development startup script
```

### Appendix C: Key Dependencies

**Backend**:
- `express`: Web framework
- `passport`: Authentication middleware
- `passport-google-oauth20`: Google OAuth strategy
- `better-sqlite3`: SQLite database driver
- `googleapis`: Google API client
- `helmet`: Security middleware
- `cors`: Cross-origin resource sharing

**Frontend**:
- `next`: React framework
- `react`: UI library
- `typescript`: Type safety
- `tailwindcss`: Utility-first CSS
- `date-fns`: Date manipulation

### Appendix D: Future Enhancements

1. **Performance Optimization**
   - Implement parallel API requests for group availability
   - Add client-side caching for calendar data
   - Use Redis for session storage

2. **Feature Additions**
   - Event creation directly from free time slots
   - Calendar event notifications
   - Mobile application (React Native)
   - Integration with additional calendar providers

3. **Scalability Improvements**
   - Migrate to PostgreSQL for larger deployments
   - Implement message queue for background jobs
   - Add load balancing for multiple server instances

4. **User Experience**
   - Drag-and-drop event rescheduling
   - Customizable time ranges (not just 9 AM - 9 PM)
   - Dark mode support
   - Accessibility improvements (ARIA labels, keyboard navigation)

---

## Conclusion

This documentation provides a comprehensive technical overview of the GroupCal application, covering architecture, implementation details, algorithms, and security considerations. The application successfully solves the social coordination problem through automated calendar integration and intelligent free time detection.

**Key Technical Achievements**:
- Secure OAuth 2.0 authentication with automatic token refresh
- Efficient database design with proper normalization
- RESTful API design with clear separation of concerns
- Responsive frontend with precise calendar event positioning
- Intelligent free time slot detection algorithm

**Learning Outcomes**:
- Full-stack web development with modern technologies
- RESTful API design and implementation
- Database design and SQL queries
- OAuth 2.0 authentication flow
- External API integration (Google Calendar)
- Algorithm design for scheduling problems
- TypeScript for type-safe frontend development

---

**Document Version**: 1.0  
**Last Updated**: November 10, 2025  
**Author**: IB Computer Science IA Student
