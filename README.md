# ElokuvaSovellus

ElokuvaSovellus is a movie discovery and community web application built by Group 5 as a web development course project. It brings movie browsing, reviews, personal movie lists, and group discussions together in one place.

The goal is to help movie enthusiasts discover something to watch, keep track of their favorites, and share recommendations with friends. The application's user interface is in Finnish.

## Features

### Discover movies

- Browse the week's trending movies on the home page.
- Explore movie listings by newest, most popular, or highest rated, with pagination.
- Search for movies and people. Searching an exact actor name also shows movies they appear in.
- Open a movie's details to see its poster, overview, and other information.
- Discover related movies through recommendations on the movie details page.
- Read public movie reviews without creating an account.

### Reviews and personal lists

- Register an account, sign in, and view your profile.
- Rate movies from 1 to 5 and add written comments.
- Edit or delete your own reviews.
- Add movies to your favorites or create custom movie lists.
- Remove movies from lists and delete custom lists you no longer need.
- Enable link sharing for a list so others can view it without signing in.
- Change your username or password, or delete your account in settings.

### Groups and discussions

- Create a group or browse available groups and request to join.
- Join groups through invitation links.
- Share movie recommendations and view group members' reviews.
- Use a general group chat and movie-specific discussion threads.
- Organize movies in group lists.
- Leave a group when you choose.
- As a group administrator, manage group details, review join requests, remove members, and grant administrator rights to other members.

## How it works

Visitors can browse and search for movies, read reviews, and open shared list links. Signing in unlocks personal features and group participation.

A typical visit might look like this:

1. Find a movie through the home page, movie listings, or search.
2. Open its details and explore reviews and related movies.
3. Sign in to save it to favorites or a custom list.
4. Rate the movie and write a review after watching it.
5. Recommend it to a group and discuss it with other members.

The React frontend sends requests to an Express REST API. The backend retrieves movie information from The Movie Database (TMDB) and stores application data, such as accounts, reviews, lists, memberships, and chat messages, in PostgreSQL. Movie posters are loaded from TMDB's image service.

Passwords are hashed with Argon2. Authentication uses JWTs stored in an HTTP-only cookie, and the backend checks access to protected features. Group chat checks for new messages approximately every three seconds.

## Screenshots

<<<<<<< Updated upstream
Add screenshots to `docs/screenshots/`, then uncomment the matching image lines below. Use these filenames or update the paths to match your own images.

=======
>>>>>>> Stashed changes
### Home page

The home page highlights the week's trending movies.

<<<<<<< Updated upstream
<!-- ![Home page showing trending movies](docs/screenshots/home.png) -->
=======
![Home page showing trending movies](docs/screenshots/Etusivu.png)
>>>>>>> Stashed changes

### Movie details and reviews

The movie details page brings together movie information, reviews, list actions, and related movies.

<<<<<<< Updated upstream
<!-- ![Movie details with reviews and related movies](docs/screenshots/movie-details.png) -->
=======
![Movie details with reviews and related movies](docs/screenshots/Moviedetails.png)
>>>>>>> Stashed changes

### Personal profile and lists

Users can access their reviews, favorites, and custom movie lists through their profile.

<<<<<<< Updated upstream
<!-- ![Personal movie lists](docs/screenshots/profile-lists.png) -->
=======
![Personal profile and movie lists](docs/screenshots/Profile.png)
>>>>>>> Stashed changes

### Group page

Groups provide a shared space for recommendations, lists, reviews, and discussions.

<<<<<<< Updated upstream
<!-- ![Group page with movie discussions](docs/screenshots/group.png) -->
=======
![Group page with movie discussions](docs/screenshots/Group.png)
>>>>>>> Stashed changes

## Technologies

| Area | Technologies |
| --- | --- |
| Frontend | React, React Router, Vite, CSS, Axios |
| Backend | Node.js, Express |
| Database | PostgreSQL |
| Authentication | JSON Web Tokens, HTTP-only cookies, Argon2 |
| Movie data | TMDB API |
| Development environment | Docker and Docker Compose |
| Backend tests | Vitest and Supertest |
| Code quality | ESLint |

## Run locally with Docker

### Prerequisites

- Git.
- Docker with Docker Compose available and running.
- A TMDB API key for movie browsing, search, and movie details.

### Setup

1. Clone this repository and open a terminal in its root directory.
2. Copy `.env.example` to `.env`.

   PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

   macOS / Linux:

   ```sh
   cp .env.example .env
   ```

3. Open `.env` and add your TMDB API key. This variable is required by the backend but is not currently included in `.env.example`:

   ```dotenv
   TMDB_API_KEY=your_tmdb_api_key
   ```

4. Replace the example `JWT_SECRET` with a long, random value. The remaining example settings provide the local Docker database and port configuration. Keep `.env` private.
5. Build and start the application:

   ```sh
   docker compose up --build
   ```

6. Once the services are healthy, open the application:

   | Service | Default address |
   | --- | --- |
   | Web application | http://localhost:5173 |
   | API health check | http://localhost:3000/api/health |
   | PostgreSQL | `localhost:5432` |

   These addresses use the default ports from `.env.example`.

Docker starts the database, backend, and frontend. The database schema in `api/init.sql` runs when PostgreSQL initializes an empty data volume. Database data persists in the named Docker volume between restarts; changes to `init.sql` are not automatically applied to an existing database.

### Useful commands

Run these commands from the repository root:

| Command | Purpose |
| --- | --- |
| `docker compose up -d` | Start the services in the background |
| `docker compose down` | Stop and remove the containers while keeping database data |
| `docker compose logs -f` | Follow service logs |
| `docker compose ps` | Show service status |
| `docker compose exec backend npm test` | Run the backend test suite |
| `docker compose exec frontend npm run lint` | Run ESLint |
| `docker compose exec frontend npm run build` | Build the frontend |

The Compose setup runs development servers with source directories mounted into the containers, so local code changes can be picked up during development.

## Project structure

```text
src/
  auth/           Authentication state and protected routes
  components/     Shared UI and feature components
  pages/          Application pages
api/
  controllers/    Request handling and application logic
  middleware/     Authentication, access checks, and error handling
  models/         Database queries and data access
  routes/         REST API routes
  tests/          Backend tests
  init.sql        Initial database schema
docs/             Project specifications and sprint documentation
docker-compose.yml
```

## Project documentation

- [Requirements specification](docs/vaatimusmaarittely.md)
- [Technical specification](docs/tekninen-maarittely.md)
- [Definition of Done](docs/definition-of-done.md)
- [Sprint 1](docs/Sprints/sprint-1.md)
- [Sprint 2](docs/Sprints/sprint-2.md)

## Team

Developed by Group 5 for the Web Application Project course.

<!-- Optional: add team members, their contributions, and a live demo link here. -->
