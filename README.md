# Bloom & Roam — Server

Backend API for **Bloom & Roam**, a women-only travel and community platform designed to help women discover destinations, connect with compatible travelers, explore group trips, and manage their travel experiences.

Built with Node.js, TypeScript, Express, and PostgreSQL.

## Tech Stack

- **Runtime:** Node.js
- **Language:** TypeScript
- **Framework:** Express.js
- **Database:** PostgreSQL
- **Database Driver:** node-postgres (`pg`)
- **Code Formatting:** Prettier
- **Linting:** ESLint
- **CI:** GitHub Actions

## Prerequisites

Make sure you have the following installed:

- [Node.js](https://nodejs.org/) (v24 or later)
- npm
- [Git](https://git-scm.com/)

PostgreSQL must also be available locally or through a database provider. Docker-based database setup will be documented separately.

## Getting Started

### 1. Clone the repository

```bash
git clone <repository-url>
cd Bloom-Roam-server
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root.

```bash
cp .env.example .env
```

On Windows PowerShell, you can use:

```powershell
Copy-Item .env.example .env
```

Update the values in `.env` according to your local environment.

Example:

```env
# Server
NODE_ENV=development
PORT=3000

# Frontend
CLIENT_URL=http://localhost:5173

# Database
DB_USER=bloom_user
DB_PASSWORD=your_password
DB_NAME=bloom_roam
DB_PORT=5432

# Database Connection
DATABASE_URL=postgresql://bloom_user:your_password@localhost:5432/bloom_roam
```

Make sure your PostgreSQL instance is running and the database credentials match your configuration.

**Never commit your `.env` file or expose database credentials.**

### 4. Run the development server

```bash
npm run dev
```

The server will start in development mode with automatic restarts when source files change.

### 5. Verify the server

Visit:

```text
http://localhost:3000/health
```

The health endpoint checks whether the server and database connection are working.

## Available Scripts

| Command                | Description                              |
| ---------------------- | ---------------------------------------- |
| `npm run dev`          | Start development server with watch mode |
| `npm run build`        | Compile TypeScript into JavaScript       |
| `npm start`            | Run the compiled application             |
| `npm run typecheck`    | Check TypeScript errors                  |
| `npm run lint`         | Run ESLint                               |
| `npm run lint:fix`     | Automatically fix supported lint issues  |
| `npm run format`       | Format project files using Prettier      |
| `npm run format:check` | Check formatting without modifying files |

## Project Structure

```text
src/
├── configs/          # Environment and database configuration
├── middlewares/      # Express middlewares
├── migrations/       # Database migrations
├── modules/          # Feature-based application modules
├── shared/
│   ├── errors/       # Global error handling
│   ├── types/        # Shared TypeScript types
│   └── utils/        # Shared utility functions
├── app.ts            # Express application configuration
└── server.ts         # Server entry point
```

Each feature module will contain its own implementation and related business logic.

## Development Workflow

We follow a feature-branch workflow to keep the `main` branch stable and make collaboration easier.

### 1. Branching

- `main` is the stable branch. Avoid pushing directly to it.
- Create a separate branch for every feature, bug fix, or other task.
- Use descriptive branch names.

Examples:

```text
feature/user-auth
feature/travel-preferences
feature/destination-discovery
fix/database-connection
refactor/error-handling
```

### 2. Making Changes

Before starting work:

1. Make sure your local `main` branch is up to date.
2. Create a new branch from `main`.
3. Implement your assigned task.
4. Test your changes locally.
5. Commit your changes using conventional commit messages.

```bash
git checkout main
git pull origin main
git checkout -b feature/your-feature
```

### 3. Commit Convention

Use the following prefixes to keep commit history consistent:

| Prefix      | Usage                         |
| ----------- | ----------------------------- |
| `feat:`     | Adding a new feature          |
| `fix:`      | Fixing a bug                  |
| `refactor:` | Restructuring existing code   |
| `docs:`     | Documentation changes         |
| `chore:`    | Configuration and maintenance |
| `style:`    | Code formatting changes       |
| `test:`     | Adding or updating tests      |

Examples:

```text
feat(auth): add user registration
fix(users): handle missing profile data
refactor(auth): simplify token validation
docs(api): update authentication endpoints
chore: update dependencies
```

### 4. Pull Request Guidelines

All changes must be submitted through a Pull Request (PR) targeting `main`.

Before creating a PR:

- Ensure your branch is up to date with `main`.
- Run ESLint and fix reported issues.
- Run TypeScript type checking.
- Check Prettier formatting.
- Ensure the project builds successfully.
- Verify that your changes don't break existing functionality.

Use this checklist when creating a PR:

- [ ] My changes address the assigned task.
- [ ] I have tested my changes locally.
- [ ] ESLint passes without errors.
- [ ] TypeScript type checking passes.
- [ ] Prettier formatting check passes.
- [ ] The project builds successfully.
- [ ] I have updated relevant documentation, if needed.

### 5. Code Review & Merging

- Every PR should be reviewed by at least one other backend team member.
- Address review comments before merging.
- Resolve merge conflicts before requesting final approval.
- Only merge after the required GitHub Actions CI checks pass.
- Use **Squash and merge** to keep the main branch history clean.

### 6. Important Guidelines

- Do not commit `.env` files, credentials, API keys, or other secrets.
- Do not push directly to `main`.
- Avoid committing generated files such as `dist/` and `node_modules/`.
- Follow the existing folder structure and naming conventions.
- Coordinate API contract or database schema changes with the backend team before implementation.
- Keep PRs focused on a single task instead of combining unrelated changes.

---

### 7. Code Quality & CI Checks

Before committing and pushing your changes, run the following commands locally:

```bash
# Automatically format code
npm run format

# Check for linting issues
npm run lint

# Check TypeScript types
npm run typecheck

# Verify Prettier formatting
npm run format:check

# Build the project
npm run build
```

**GitHub Actions CI**

GitHub Actions automatically runs the following checks on every push to `main` and every Pull Request targeting `main`:

- ESLint
- Prettier formatting check
- TypeScript type checking
- Project build

**Important:**

- Prettier formatting is performed locally using `npm run format`.
- CI only checks formatting using `npm run format:check`; it does not automatically modify files.
- If any CI check fails, fix the issue locally and push the changes again.
- PRs should only be merged after all required CI checks pass.

Please communicate with the backend team before making changes that affect shared configurations, database schemas, or API contracts.
