# Requirements, Sitemap, User Flow and Wireframes

## 1. Problem Statement
Teams need one place to manage projects, assign tasks, and track progress. This application lets managers create projects and assign tasks, lets team members update their own task status, and gives admins control over users. Each person sees only what their role allows.

## 2. Users and Roles
| Role | Description |
|---|---|
| Administrator | Full access: all projects, tasks and users |
| Manager | Creates projects, creates and assigns tasks in own projects, tracks progress |
| Team Member | Views assigned tasks and updates their status |

## 3. Functional Requirements
| ID | Requirement |
|---|---|
| FR1 | A user can register (as member) and log in |
| FR2 | Pages other than login/register are accessible only when logged in |
| FR3 | The dashboard shows total projects, open, in-progress, completed and overdue tasks based on the role |
| FR4 | Admin and manager can create, edit and delete projects (manager: own projects only) |
| FR5 | Admin and manager can create, edit, delete and assign tasks |
| FR6 | A member can change the status of tasks assigned to them |
| FR7 | Projects and tasks can be searched, filtered, sorted and paginated |
| FR8 | Admin can change user roles and delete users |
| FR9 | Forms show validation errors; the app shows loading, empty, success and error states |
| FR10 | A project details page shows the project and its tasks with a progress bar |

## 4. Non-Functional Requirements
| ID | Requirement |
|---|---|
| NFR1 | Passwords are stored hashed (bcrypt), never in plain text |
| NFR2 | Authorization is enforced on the server, not only in the UI |
| NFR3 | All input is validated on both client and server |
| NFR4 | The UI is responsive on desktop, tablet and mobile |
| NFR5 | Secrets are kept in environment variables, not in source code |
| NFR6 | The project runs locally with `npm install`, `npm run seed`, `npm start` |
| NFR7 | Error messages are meaningful and do not leak internal details |

## 5. Sitemap
```mermaid
flowchart TD
    A[login.html] --> B[dashboard.html]
    A2[register.html] --> B
    B --> C[projects.html]
    B --> D[tasks.html]
    B --> E[users.html - admin only]
    C --> F[project-details.html?id=N]
    F --> G[Task create / edit modal]
    D --> G
    C --> H[Project create / edit modal]
```

## 6. User Flow
```mermaid
flowchart TD
    S[Open app] --> L{Logged in?}
    L -- No --> LG[Login or Register]
    LG --> V{Valid?}
    V -- No --> ER[Show error] --> LG
    V -- Yes --> DB[Dashboard]
    L -- Yes --> DB
    DB --> R{Role}
    R -- Admin --> AD[Manage projects, tasks, users]
    R -- Manager --> MG[Create project, add and assign tasks]
    R -- Member --> MB[View assigned tasks, update status]
    AD --> LO[Logout]
    MG --> LO
    MB --> LO
```

Key workflow (manager): Login, Projects, New Project, open project, Add Task, assign to member, member logs in, changes status, manager sees updated progress on the dashboard.

## 7. Wireframes (basic)

### Login
```
+--------------------------------+
|        Welcome back            |
|  Email    [__________________] |
|  Password [__________________] |
|  [          Login           ]  |
|  New here? Create an account   |
+--------------------------------+
```

### Dashboard
```
+----------------------------------------------------+
| TaskManager  Dashboard Projects Tasks   Name [role] [Logout] |
+----------------------------------------------------+
| Dashboard                                          |
| [Projects] [Open] [In Progress] [Completed]        |
| [Total Tasks] [Overdue]                            |
| Quick links: [View Projects] [View Tasks]          |
+----------------------------------------------------+
```

### Projects
```
+----------------------------------------------------+
| Projects                         [+ New Project]   |
| [Search___] [Status v] [Sort v]                    |
| +-----------+ +-----------+ +-----------+          |
| | Name      | | Name      | | Name      |          |
| | desc      | | desc      | | desc      |          |
| | [=====  ] | | [==     ] | | [       ] |          |
| | Edit Del  | | Edit Del  | | Edit Del  |          |
| +-----------+ +-----------+ +-----------+          |
|          [Previous]  Page 1 of 2  [Next]           |
+----------------------------------------------------+
```

### Tasks
```
+----------------------------------------------------------+
| Tasks                                   [+ New Task]     |
| [Search___] [Status v] [Priority v] [Sort v]             |
| Title | Project | Status v | Priority | Assignee | Due | Actions |
| ...rows...                                               |
|              [Previous]  Page 1 of 3  [Next]             |
+----------------------------------------------------------+
```

### Task form (modal)
```
+------------------------+
| New Task               |
| Project  [select v]    |
| Title    [__________]  |
| Description [_______]  |
| Assign to [select v]   |
| Status [v] Priority [v]|
| Due date [____-__-__]  |
|     [Cancel]  [Save]   |
+------------------------+
```

## 8. UI Design Notes
- Consistent layout: top navbar, content container, cards, tables
- Status badges are colour-coded (open = yellow, in progress = blue, completed = green)
- Feedback: toast messages for success/error, inline field errors, loading spinner, empty-state text
- Responsive: CSS grid wraps cards, tables scroll horizontally on small screens, media queries for tablet and mobile
