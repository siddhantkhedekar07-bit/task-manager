# Task & Team Collaboration Manager

A full-stack web application to manage projects, assign tasks, track progress and view a role-based dashboard. 

## Features
- Register / login with hashed passwords and JWT authentication
- Three roles: Admin, Manager, Team Member with role-based permissions enforced on the server
- Projects: create, view, edit, delete
- Tasks: create, assign to a user, edit, delete, change status (open / in progress / completed), priority, due date
- Search, filter, sort and pagination on projects and tasks
- Dashboard with counts (projects, open, in-progress, completed, overdue tasks) based on the user's role
- Client-side and server-side validation, loading / empty / success / error states
- Responsive layout (desktop, tablet, mobile)

## Tech Stack
| Layer | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript (no framework) |
| Backend | Node.js, Express 5 |
| Database | SQLite (`better-sqlite3`) |
| Auth | JWT (`jsonwebtoken`), password hashing (`bcryptjs`) |
| Config | `dotenv` |

**Why these choices:** I know HTML/CSS/JavaScript, so Node.js + Express lets me use the same language on the backend. SQLite is relational (same SQL I know from MySQL) and needs no separate server, so the project runs with a few commands.

## Architecture
```
Browser (public/ HTML, CSS, JS)
        |  fetch() with JWT token
        v
Express server (server.js)
   -> middleware/auth.js  (authenticate, authorize)
   -> routes/ (auth, users, projects, tasks, dashboard)
        v
SQLite database (database/app.db)
```
The frontend is served by the same Express server, so one command runs everything.

## Setup & Run
1. Install Node.js (LTS) and Git
2. Clone the repository
   ```bash
   git clone https://github.com/siddhantkhedekar07-bit/task-manager.git
   cd task-manager
   ```
3. Install dependencies
   ```bash
   npm install
   ```
4. Create a `.env` file (copy `.env.example`) and set values
5. Load demo data
   ```bash
   npm run seed
   ```
6. Start the server
   ```bash
   npm start
   ```
7. Open http://localhost:3000/login.html

The database file is created automatically on first run.

## Environment Variables
| Variable | Description | Example |
|---|---|---|
| `PORT` | Port for the server | `3000` |
| `JWT_SECRET` | Secret used to sign tokens (server will not start without it) | any long random string |

Real secrets are never committed. `.env` is in `.gitignore`; use `.env.example` as a template.

## Demo Accounts (fake data created by the seed script)
| Role | Email | Password |
|---|---|---|
| Admin | admin@demo.com | Admin@123 |
| Manager | manager@demo.com | Manager@123 |
| Member | aman@demo.com | Member@123 |
| Member | neha@demo.com | Member@123 |

## Role Permissions
| Action | Admin | Manager | Member |
|---|---|---|---|
| View projects | All | Own | Where they have a task |
| Create project | Yes | Yes | No |
| Edit / delete project | Any | Own | No |
| View tasks | All | Tasks in own projects | Assigned to them |
| Create / assign task | Any project | Own projects | No |
| Edit / delete task | Yes | Own projects | No |
| Change task status | Yes | Yes | Own tasks (status only) |
| Manage users | Yes | No | No |

## Documentation
- [Database design and ER diagram](docs/DATABASE.md)
- [API documentation](docs/API.md)
- [Requirements, sitemap, user flow, wireframes](docs/REQUIREMENTS.md)  <!-- TODO: add when ready -->
- [Test cases and results](docs/TESTING.md)  <!-- TODO: add when ready -->

## Screenshots

- Login
- Dashboard (admin / manager / member)
- Projects list
- Project details
- Tasks list
- Users (admin)

## Security Practices
- Passwords hashed with bcrypt
- JWT with 8-hour expiry; protected routes on frontend and backend
- Role checks and ownership checks on every protected API route
- Prepared SQL statements (no SQL injection); sort columns come from a whitelist
- Input validation on both client and server
- Output escaping on the frontend to prevent XSS
- Registration always creates a `member`, nobody can make themselves admin
- Generic error messages, no internal details leaked

## Known Limitations

- No automated tests (tests were done manually)
- No rate limiting on login
- Token is stored in localStorage (httpOnly cookies would be safer)
- No password reset, notifications or file attachments
- Not deployed; runs locally

## Future Improvements
- Automated tests
- Task comments and notifications
- Password reset
- Deployment

## AI Assistance Disclosure
I used Claude (Anthropic) as a coding and learning assistant in this project.


**Where AI helped:**
- Backend code: Express server, routes, authentication and role-based middleware
- Database schema and seed script
- Frontend: HTML, CSS and JavaScript



**What I did myself:**
- Reviewed the code, tested it, and fixed the issues.
- Learned new concepts and understood how different parts of the project work together.
- Updated the documentation and added my own screenshots and test results.
- Made decisions about the project setup, tech stack, and features.


I have reviewed the AI-generated code and understand it.

## Author
Siddhant Khedkeat
