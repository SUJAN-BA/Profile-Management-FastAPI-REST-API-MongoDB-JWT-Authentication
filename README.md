# Profile Management System

A full-stack profile management application built with **React**, **FastAPI**, and **MongoDB**. FastAPI provides the REST API and serves the React production build, so the web application and API are available from one Uvicorn server and one origin.

The application gives registered users a place to manage personal and academic information, connected profiles, and a profile picture. It includes a protected dashboard, profile completion tracking, and account password controls. The backend also retains a small Todo CRUD API.

## Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Requirements](#requirements)
- [Setup and Run](#setup-and-run)
- [Environment Variables](#environment-variables)
- [Application Workflow](#application-workflow)
- [API Reference](#api-reference)
- [Screenshots](#screenshots)
- [Security Notes](#security-notes)
- [Future Enhancements](#future-enhancements)
- [Author](#author)

## Features

### Accounts and authentication

- Register with an email address and password, and sign in with those credentials.
- Passwords are hashed before they are stored.
- JWT bearer tokens protect authentication and profile endpoints.
- The React app keeps the access token in `sessionStorage`, checks the session with the current-user endpoint, and provides protected Dashboard and Profile routes.
- Logout revokes the current token on the backend and clears the browser session token.
- Change password verifies the current password, hashes the new password, revokes the current token, and prompts the user to sign in again.

### Profile management

- Create, view, and edit one profile per account. Saving uses an upsert keyed by the authenticated user's ID, so editing does not create duplicate profiles.
- Manage name, phone number, date of birth, gender, JSS College membership, branch, hobbies, interests, and permanent address.
- Optionally add LinkedIn and GitHub URLs. The backend validates their URL format and host.
- View a completion percentage and a list of profile fields that are still missing.
- Upload or replace a JPG, PNG, or WebP profile picture (maximum 5 MiB). Cloudinary stores the image and the profile stores its secure URL.
- Delete the profile picture from the profile and, when a Cloudinary public ID exists, from Cloudinary.
- Click an uploaded profile picture to open a responsive preview. Close it with the close button, by clicking the overlay, or with Escape. The default avatar does not open a preview.

### Frontend experience

- Responsive React pages for Login, Registration, Dashboard, and Profile.
- Reusable form, navigation, modal, progress, and profile-card components.
- Client-side validation for required form fields, email format, password length, optional profile URLs, and profile picture format/size.
- Shared success, error, warning, and information toast notifications with icons, dismissal controls, duplicate suppression, and automatic dismissal.
- Motion-based page transitions and a responsive dark visual theme.

### Additional backend API

- The backend exposes Todo list, create, update, and soft-delete endpoints.
- These Todo endpoints currently have **no authentication or per-user ownership checks**, and the React navigation does not include a Todo interface. See [Security Notes](#security-notes) before exposing them publicly.

## Technology Stack

### Frontend

| Technology | Use |
| --- | --- |
| React 19 | Component-based user interface |
| React Router 7 | Client-side routes and protected-page navigation |
| Vite 8 | Frontend development tooling and production build |
| Axios | Same-origin REST API requests |
| Framer Motion | Page, modal, and toast transitions |
| Lucide React | Interface icons |

### Backend

| Technology | Use |
| --- | --- |
| Python 3.10+ | Backend runtime (the source uses Python 3.10 union type syntax) |
| FastAPI | REST API, request validation, and OpenAPI documentation |
| Uvicorn | ASGI server and production-build host |
| Pydantic | Authentication, profile, and Todo request models |
| PyMongo | MongoDB client |

### Database

- **MongoDB** stores accounts, profiles, revoked-token records, and Todo items.
- The database name is currently `todo_db`; collection names are `users`, `profiles`, `revoked_tokens`, and `todo_data`.

### Authentication and security

- **PyJWT** signs and verifies HS256 access tokens.
- **pwdlib** provides the recommended password hasher; the `argon2` extra is installed.
- **HTTP Bearer authentication** protects account and profile endpoints.
- **python-dotenv** loads local environment settings, and **certifi** supplies the MongoDB TLS CA bundle.

### Cloud and development tools

- **Cloudinary** stores profile-picture images.
- **python-multipart** parses uploaded image files.
- **Node.js and npm** install and build the React frontend.
- **Postman** artifacts are present in the repository; FastAPI's Swagger UI is available at `/docs`.

## Architecture

The browser downloads the React build from FastAPI. React sends same-origin requests to `/api/...`; protected calls include the JWT bearer token. FastAPI validates requests and reads or writes MongoDB. Profile-picture endpoints communicate with Cloudinary.

```mermaid
flowchart LR
    Browser[Browser]
    React[React SPA<br/>Production build]
    FastAPI[FastAPI on Uvicorn<br/>REST API and static host]
    Mongo[(MongoDB)]
    Cloudinary[Cloudinary]

    Browser --> React
    React -->|Same-origin /api requests<br/>Bearer token when required| FastAPI
    FastAPI --> Mongo
    FastAPI -->|Profile image upload/delete| Cloudinary
    FastAPI -->|Serves index.html and assets| Browser
```

In the deployed local setup, there is no separate React server: Vite builds into `frontend-react/dist`, and `main.py` serves those assets and the SPA fallback. MongoDB remains a separate required database service.

## Project Structure

```text
.
├── .env.example
├── .gitignore
├── README.md
├── configrations.py
├── main.py
├── requirements.txt
├── postman_collection.json
├── database/
│   ├── auth_models.py
│   ├── models.py
│   ├── profile_models.py
│   └── schemas.py
├── routers/
│   ├── auth.py
│   └── profile.py
├── postman/                         # Postman workspace metadata
├── .postman/                        # Postman workspace resources
└── frontend-react/
    ├── index.html
    ├── package.json
    ├── package-lock.json
    ├── vite.config.js
    ├── public/
    │   ├── favicon.svg
    │   └── icons.svg
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── index.css
        ├── assets/
        ├── components/
        │   ├── InputField.jsx
        │   ├── LoadingScreen.jsx
        │   ├── Modal.jsx
        │   ├── Navbar.jsx
        │   ├── ProfileCard.jsx
        │   ├── ProgressIndicator.jsx
        │   ├── ProtectedRoute.jsx
        │   └── ToastViewport.jsx
        ├── context/
        │   ├── AuthContext.jsx
        │   ├── NotificationContext.jsx
        │   └── notificationStore.js
        ├── hooks/
        │   └── useNotifications.js
        ├── layouts/
        │   ├── AppLayout.jsx
        │   └── AuthLayout.jsx
        ├── pages/
        │   ├── DashboardPage.jsx
        │   ├── LoginPage.jsx
        │   ├── ProfilePage.jsx
        │   └── RegisterPage.jsx
        ├── services/
        │   └── api.js
        └── utils/
            └── formValidation.js
```

### Important files

- `main.py` creates the FastAPI application, registers the Todo/auth/profile routers, creates MongoDB indexes during startup, serves the React build, and provides the SPA route fallback.
- `configrations.py` loads `MONGODB_URI`, configures the MongoDB client, and selects the database and collections.
- `routers/auth.py` implements registration, login, current-user lookup, password changes, logout, and bearer-token validation.
- `routers/profile.py` implements profile CRUD, completion calculation, and Cloudinary picture operations.
- `database/auth_models.py`, `database/profile_models.py`, and `database/models.py` define request models and validation rules. `database/schemas.py` serializes Todo documents for API responses.
- `frontend-react/src/services/api.js` centralizes Axios API calls and backend error formatting.
- `frontend-react/src/context/AuthContext.jsx` manages the authenticated user and browser token; notification context and hooks provide shared toast messages.
- `frontend-react/src/pages/` contains the route-level Login, Register, Dashboard, and Profile experiences.

## Requirements

- Python 3.10 or newer
- Node.js 20.19+ or 22.12+ and npm (required by the installed Vite version)
- A reachable MongoDB instance, local or hosted
- Cloudinary account credentials for profile-picture upload and deletion
- Git

## Setup and Run

These steps build the React production bundle and run the complete web application through **one Uvicorn server**. Do not start `npm run dev` for this setup.

### 1. Clone the repository

```bash
git clone https://github.com/SUJAN-BA/FastAPI-Mongo--CRUD.git
cd FastAPI-Mongo--CRUD
```

### 2. Configure environment variables

Copy the example file and edit `.env`:

**PowerShell**

```powershell
Copy-Item .env.example .env
notepad .env
```

**macOS/Linux**

```bash
cp .env.example .env
```

Set `MONGODB_URI` to a reachable MongoDB connection string. Generate a unique JWT secret of at least 32 bytes, for example:

```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

Cloudinary variables are needed for picture operations. Replace the example values with credentials from your Cloudinary account; do not commit `.env`.

### 3. Install Python dependencies

From the repository root:

```bash
python -m venv .venv
```

Activate the virtual environment:

```powershell
# Windows PowerShell
.\.venv\Scripts\Activate.ps1
```

```bash
# macOS/Linux
source .venv/bin/activate
```

Then install the backend packages:

```bash
python -m pip install -r requirements.txt
```

### 4. Install and build the React frontend

```bash
cd frontend-react
npm ci
npm run build
cd ..
```

The production files are generated in `frontend-react/dist`. Rebuild after frontend source changes so FastAPI serves the latest version.

### 5. Start the application

From the repository root, with the Python environment activated:

```bash
python -m uvicorn main:app --reload
```

Open:

- Application: <http://127.0.0.1:8000>
- Registration: <http://127.0.0.1:8000/register>
- Login: <http://127.0.0.1:8000/login>
- OpenAPI / Swagger UI: <http://127.0.0.1:8000/docs>

FastAPI serves the React build, including `/login`, `/register`, `/dashboard`, `/home`, and `/profile`, and returns the React entry point for frontend-route refreshes. API routes are registered before the frontend fallback.

## Environment Variables

The root `.env.example` contains these names and safe placeholders:

```dotenv
MONGODB_URI=mongodb://localhost:27017
JWT_SECRET_KEY=replace_with_a_random_secret_at_least_32_bytes_long
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string. The database name is selected in `configrations.py`. |
| `JWT_SECRET_KEY` | Yes | Secret used to sign access tokens; the backend requires at least 32 bytes. |
| `JWT_ALGORITHM` | Optional in code; shown in example | Must be `HS256`. |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Optional in code; shown in example | Positive token lifetime in minutes; defaults to `60`. |
| `CLOUDINARY_CLOUD_NAME` | For image operations | Cloudinary cloud name. |
| `CLOUDINARY_API_KEY` | For image operations | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | For image operations | Cloudinary API secret. |

`python-dotenv` reads `.env` from the project root. Keep real credentials out of source control and use `.env.example` only for placeholders.

## Application Workflow

1. FastAPI serves the React app when the user opens the site.
2. A new user submits email and password on the Registration page. The backend validates the values, hashes the password, and stores the account.
3. The user signs in. FastAPI verifies the password and returns a JWT access token.
4. React stores the token for the current browser session and requests the current-user endpoint. `ProtectedRoute` uses that session to guard the Dashboard and Profile routes.
5. The Dashboard summarizes account and profile status, including completion.
6. On the Profile page, the user creates or views their profile. Saving uses the authenticated user's ID and upserts the existing profile.
7. The user can edit profile details, add social URLs, upload/preview/delete a profile picture, and change their password. Profile completion is calculated from 12 fields, with missing fields returned by the API.
8. Logout calls the backend to revoke the current token and clears the browser's session token.

## API Reference

All endpoints are served from the same origin at `http://127.0.0.1:8000`. Protected endpoints require:

```http
Authorization: Bearer <access_token>
```

### Authentication

| Method | Endpoint | Authentication | Purpose and response |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Create an account. Returns `201` with `id` and normalized `email`; duplicate email returns `409`. |
| `POST` | `/api/auth/login` | Public | Verify credentials. Returns `200` with `access_token`, `token_type`, and `expires_in`; invalid credentials return `401`. |
| `GET` | `/api/auth/me` | Bearer token | Return the authenticated user's `id` and `email`. |
| `PUT` | `/api/auth/change-password` | Bearer token | Verify and replace the password, then revoke the current token. Incorrect current password or reusing the same password returns `400`. |
| `POST` | `/api/auth/logout` | Bearer token | Revoke the current token and return a logout message. |

Registration request:

```json
{
  "email": "you@example.com",
  "password": "a-password-with-at-least-8-characters"
}
```

Login uses the same body. Passwords must be 8–128 characters for registration; the login request accepts 1–128 characters. Email syntax is validated by Pydantic's `EmailStr`.

Change-password request:

```json
{
  "current_password": "current-password",
  "new_password": "new-password-with-8-or-more-characters"
}
```

### Profile

| Method | Endpoint | Authentication | Purpose and response |
| --- | --- | --- | --- |
| `GET` | `/api/profile/` | Bearer token | Return the current user's profile and completion data. Returns `404` until a profile has been created. |
| `PUT` | `/api/profile/` | Bearer token | Create or update the current user's profile; returns the stored profile and completion data. |
| `GET` | `/api/profile/completion` | Bearer token | Return `percentage` and `missing_fields`; a user with no profile receives `0` and all fields missing. |
| `POST` | `/api/profile/picture` | Bearer token | Upload a multipart file under the field name `file`; returns `profile_picture_url` and a message. |
| `DELETE` | `/api/profile/picture` | Bearer token | Delete the saved picture and return a message. |

Profile update request:

```json
{
  "name": "Sujan BA",
  "phone_number": "+1 555 123 4567",
  "date_of_birth": "2004-01-15",
  "gender": "prefer_not_to_say",
  "is_jss_student": true,
  "hobbies": ["Reading", "Music"],
  "interests": ["Technology", "Programming"],
  "address": "Permanent address",
  "branch": "CSE",
  "linkedin_url": "https://www.linkedin.com/in/example",
  "github_url": "https://github.com/example"
}
```

`name`, `phone_number`, `date_of_birth`, `gender`, `is_jss_student`, `address`, and `branch` are required. `hobbies` and `interests` default to empty lists; social URLs may be `null`. Allowed values are:

- `gender`: `male`, `female`, `non_binary`, `other`, `prefer_not_to_say`
- `branch`: `ISE`, `CSE`, `ECE`, `MECH`
- `hobbies`: `Reading`, `Sports`, `Music`, `Travelling`
- `interests`: `Technology`, `Programming`, `Business`, `Data Science`

The backend validates phone number format, prevents future birth dates, and restricts LinkedIn and GitHub URLs to their respective domains. The profile picture is managed through the separate upload/delete endpoints, not through this JSON body.

Picture uploads accept `image/jpeg`, `image/png`, and `image/webp` up to 5 MiB and require that the user has already created a profile. Cloudinary configuration/upload errors are returned as API errors (including `503` when image storage is not configured).

### Todo API

These endpoints currently do not require authentication.

| Method | Endpoint | Purpose and response |
| --- | --- | --- |
| `GET` | `/api/todos/` | Return all non-deleted Todo records. Each item exposes `id`, `title`, `description`, `status`, `creation`, and `updated_at`. |
| `POST` | `/api/todos/` | Create a Todo; returns `201` with its `id`. |
| `PUT` | `/api/todos/{task_id}` | Update an existing Todo; preserves its original creation time. Invalid ID returns `400`; missing/deleted item returns `404`. |
| `DELETE` | `/api/todos/{task_id}` | Soft-delete a Todo; returns a message. Invalid ID returns `400`; missing item returns `404`. |

Create/update request body:

```json
{
  "title": "Review profile",
  "description": "Check profile details",
  "is_completed": false
}
```

`title` and `description` are required. `is_completed`, `is_deleted`, `creation`, and `updated_at` have model defaults; update requests set `updated_at` on the server and preserve `creation`.

FastAPI also provides interactive request/response schemas at `/docs`.

## Screenshots

No application screenshots are currently included in the repository. Add captured images here when available; the following are placeholders, not file paths:

| Screen | Screenshot |
| --- | --- |
| Login page | _Screenshot placeholder_ |
| Profile management | _Screenshot placeholder_ |
| Dashboard | _Screenshot placeholder_ |
| Profile edit mode | _Screenshot placeholder_ |
| Profile picture preview | _Screenshot placeholder_ |

## Security Notes

- Account passwords are hashed with `pwdlib` before storage; plaintext passwords are not stored.
- Access tokens use HS256 and include a subject, unique token ID (`jti`), and expiration. The application rejects invalid, expired, or revoked tokens.
- Logout and password changes store revoked token IDs in `revoked_tokens`; a MongoDB TTL index removes expired records.
- `users.email` and `profiles.user_id` have unique indexes created during FastAPI startup.
- Authentication and profile endpoints use HTTP Bearer validation. React stores the token in `sessionStorage`, which limits persistence to the current tab session but remains accessible to same-origin JavaScript. Protect the frontend against XSS and serve production traffic over HTTPS.
- Keep `.env` private. Use a unique production JWT secret and restrict MongoDB and Cloudinary credentials.
- MongoDB connections use the CA bundle supplied by `certifi`.
- **Todo API limitation:** `/api/todos/` currently has no authentication or ownership checks. Do not expose it to untrusted users without adding appropriate authorization.
- Registration email verification, password reset, rate limiting, and refresh tokens are not currently implemented.

## Future Enhancements

These are possible next steps, not current features:

- Require authentication and user-level ownership checks for Todo endpoints; optionally add a React Todo interface.
- Add email verification and a secure password-reset workflow.
- Add token refresh support or move to an appropriately protected cookie-based session design.
- Expand automated backend, frontend, and end-to-end test coverage.
- Add deployment automation, structured monitoring, and operational health checks.

## Author

**Sujan BA**

- GitHub: [SUJAN-BA](https://github.com/SUJAN-BA)
- LinkedIn: [linkedin.com/in/sujanba](https://www.linkedin.com/in/sujanba/)
- Email: [sujanbanov2004@gmail.com](mailto:sujanbanov2004@gmail.com)
