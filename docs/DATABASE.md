# Database Design

Database: **SQLite** (file: `database/app.db`, auto-created on first run).
Schema file: `database/schema.sql`. Seed data: `database/seed.js`.

## ER Diagram
![ER Diagram](er-diagram.png)

## Relationships
| Relationship | Type | Foreign key |
|---|---|---|
| User -> Projects | One-to-Many | `projects.created_by` -> `users.id` |
| Project -> Tasks | One-to-Many | `tasks.project_id` -> `projects.id` (ON DELETE CASCADE) |
| User -> Tasks (assignee) | One-to-Many | `tasks.assignee_id` -> `users.id` (ON DELETE SET NULL) |

## Tables

### users
| Column | Type | Constraints |
|---|---|---|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT |
| name | TEXT | NOT NULL |
| email | TEXT | NOT NULL, UNIQUE |
| password_hash | TEXT | NOT NULL (bcrypt hash, never plain text) |
| role | TEXT | NOT NULL, DEFAULT 'member', CHECK in (admin, manager, member) |
| created_at | TEXT | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

### projects
| Column | Type | Constraints |
|---|---|---|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT |
| name | TEXT | NOT NULL |
| description | TEXT | |
| status | TEXT | NOT NULL, DEFAULT 'active', CHECK in (active, completed, archived) |
| created_by | INTEGER | NOT NULL, FOREIGN KEY -> users(id) |
| created_at | TEXT | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

### tasks
| Column | Type | Constraints |
|---|---|---|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT |
| title | TEXT | NOT NULL |
| description | TEXT | |
| status | TEXT | NOT NULL, DEFAULT 'open', CHECK in (open, in_progress, completed) |
| priority | TEXT | NOT NULL, DEFAULT 'medium', CHECK in (low, medium, high) |
| due_date | TEXT | format YYYY-MM-DD, optional |
| project_id | INTEGER | NOT NULL, FOREIGN KEY -> projects(id) ON DELETE CASCADE |
| assignee_id | INTEGER | FOREIGN KEY -> users(id) ON DELETE SET NULL |
| created_at | TEXT | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

## Indexes
| Index | Column | Why |
|---|---|---|
| idx_tasks_project | tasks.project_id | Fast "tasks of a project" lookups |
| idx_tasks_assignee | tasks.assignee_id | Fast "my tasks" lookups |
| idx_tasks_status | tasks.status | Fast status filter and dashboard counts |
| (automatic) | users.email | UNIQUE constraint creates an index |

## Design decisions
- CHECK constraints keep invalid roles/statuses out even if the API is bypassed.
- ON DELETE CASCADE: deleting a project removes its tasks.
- ON DELETE SET NULL: deleting a user keeps tasks but unassigns them.
- A user who owns projects cannot be deleted (foreign key protects data).
- All queries use prepared statements (`?`) to prevent SQL injection.
- SQLite was chosen because it is relational, needs no separate server, and the project runs with a few commands.

## Setup
Tables are created automatically when the server starts (`database/db.js` runs `schema.sql`).
Demo data: `npm run seed`.
