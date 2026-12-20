# API Documentation

Base URL: `http://localhost:3000/api`
All endpoints except register/login need the header: `Authorization: Bearer <token>`
Body format: JSON.

## Status codes used
| Code | Meaning |
|---|---|
| 200 | OK |
| 201 | Created |
| 400 | Validation error / bad input |
| 401 | Not logged in / invalid token |
| 403 | Logged in but not permitted |
| 404 | Record not found |
| 409 | Conflict (duplicate email, user owns projects) |
| 500 | Server error (generic message, no internal details) |

Error format: `{ "error": "message" }`

---

## Auth
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | /auth/register | Public | Create account (role is always `member`) |
| POST | /auth/login | Public | Login, returns token + user |
| GET | /auth/me | Logged in | Current user |

**POST /auth/register** body: `{ "name": "Ravi", "email": "ravi@x.com", "password": "secret123" }`
Validation: name >= 2 chars, valid email, password >= 6 chars. Returns 201 / 400 / 409.

**POST /auth/login** body: `{ "email": "admin@demo.com", "password": "Admin@123" }`
Success 200: `{ "token": "...", "user": { "id": 1, "name": "Admin User", "email": "...", "role": "admin" } }`
Wrong credentials: 401 `Invalid email or password`.

---

## Users
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | /users?role=member | Admin, Manager | List users (for assign dropdown) |
| PUT | /users/:id/role | Admin | Change role. Body: `{ "role": "manager" }` |
| DELETE | /users/:id | Admin | Delete user (not yourself, not a project owner) |

---

## Projects
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | /projects | All roles (scoped) | List with search, filter, sort, pagination |
| GET | /projects/:id | Admin, owner Manager, Member with a task in it | Project details |
| POST | /projects | Admin, Manager | Create project |
| PUT | /projects/:id | Admin, owner Manager | Update project |
| DELETE | /projects/:id | Admin, owner Manager | Delete project and its tasks |

**Query params (GET /projects):** `q` (search), `status` (active/completed/archived), `sort` (name/status/created_at), `order` (asc/desc), `page`, `limit` (max 50).
**Scope:** Admin sees all, Manager sees own, Member sees projects where they have a task.

**POST/PUT body:** `{ "name": "Website", "description": "optional", "status": "active" }`
Validation: name 2-100 chars, description <= 500, status must be valid.

**List response:**
```json
{ "data": [ { "id": 1, "name": "...", "task_count": 3, "completed_count": 1 } ],
  "pagination": { "page": 1, "limit": 10, "total": 2, "totalPages": 1 } }
```

---

## Tasks
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | /tasks | All roles (scoped) | List with search, filter, sort, pagination |
| GET | /tasks/:id | Admin, owner Manager, assigned Member | Task details |
| POST | /tasks | Admin, Manager (own project) | Create and assign task |
| PUT | /tasks/:id | Admin, owner Manager (all fields); assigned Member (status only) | Update task |
| DELETE | /tasks/:id | Admin, owner Manager | Delete task |

**Query params (GET /tasks):** `project_id`, `assignee_id`, `status` (open/in_progress/completed), `priority` (low/medium/high), `q`, `sort` (created_at/due_date/title/status/priority), `order`, `page`, `limit`.
**Scope:** Admin all, Manager tasks of own projects, Member only own assigned tasks.

**POST body:**
```json
{ "project_id": 1, "title": "Build navbar", "description": "optional",
  "assignee_id": 3, "status": "open", "priority": "high", "due_date": "2026-12-30" }
```
Validation: title 2-150 chars, valid status/priority, due_date `YYYY-MM-DD`, assignee must exist, project must exist.

**PUT by Member:** only `{ "status": "completed" }` is accepted; other fields are ignored.

---

## Dashboard
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | /dashboard | All roles (scoped) | Counts based on role |

Response: `{ "role": "manager", "stats": { "totalProjects": 2, "totalTasks": 6, "openTasks": 3, "inProgressTasks": 2, "completedTasks": 1, "overdueTasks": 0 } }`
Admin also gets `totalUsers`.
