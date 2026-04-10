# RideBooking

A simple ride-planning web app with user authentication and an interactive map.

## What it does

- Register / login with email and password
- After login, shows a map (Leaflet + OpenStreetMap, no API key needed)
- Type an address or click directly on the map to set pickup and drop locations
- Calculates straight-line distance (Haversine formula) and estimated travel time

## Stack

| Layer    | Tech                              |
|----------|-----------------------------------|
| Frontend | React 19, React Router v6, Leaflet |
| Backend  | Go, Gorilla Mux, gorilla/handlers |
| Database | PostgreSQL                        |
| Auth     | bcrypt passwords + server sessions |

---

## Setup

### 1. Database

Make sure PostgreSQL is running, then create the database:

```bash
psql -U postgres -c "CREATE DATABASE authdb;"
```

The app creates the `users` and `sessions` tables automatically on first run.

### 2. Backend

```bash
cd backend
go mod tidy
go run main.go
```

Server starts on `http://localhost:8080`.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

App starts on `http://localhost:5173`.  
Open that URL in your browser and you're good to go.

---

## Project structure

```
rideBooking/
├── backend/
│   ├── database/
│   │   └── db.go          # DB init, table creation
│   ├── models/
│   │   └── user.go        # User + session CRUD, bcrypt helpers
│   └── main.go            # HTTP routes, auth middleware
└── frontend/
    └── src/
        ├── App.jsx                          # Routes + PrivateRoute guard
        ├── main.jsx                         # Entry point, BrowserRouter
        └── components/
            ├── LoginSignup/
            │   ├── Loginsignup.jsx          # Register + login form, API calls
            │   └── Loginsignup.css
            └── homepage/
                ├── Home.jsx                 # Map, geocoding, distance calc
                └── Home.css
```

## API endpoints

| Method | Path            | Auth required | Description              |
|--------|-----------------|---------------|--------------------------|
| POST   | /api/register   | No            | Create account           |
| POST   | /api/login      | No            | Login, returns token     |
| POST   | /api/logout     | Yes (Bearer)  | Invalidate session token |
| GET    | /api/health     | No            | Server health check      |
