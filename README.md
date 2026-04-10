RideBooking or RideCalculating :-

-> This is a full-stack ride booking and planning app.
Users can log in, choose pickup and drop locations, and see distance and time on a map.

Features :-
-> User can register and login using email and password
-> After login, user gets access to the main page
-> Map is shown using Leaflet
User can:
    -> Click on map to select location
    -> Or type address (auto suggestions available)
-> Distance is calculated using Haversine formula
-> Travel time is also estimated
-> Ride history is saved and shown in sidebar

Distance Calculation (Haversine Formula)

-> In this project, distance between pickup and drop locations is calculated using the Haversine formula.

----------formula---------

Simple Explanation :-

-> Earth is round, not flat
-> So we cannot use normal straight-line distance
-> This formula calculates the shortest distance between two points on Earth

? What we use in code ?
Latitude and Longitude of pickup location
Latitude and Longitude of drop location
Earth radius ≈ 6371 km

? Why I used this ?
Gives accurate distance for real-world locations
Useful for ride booking apps, maps, delivery apps

Tech Stack :=

Frontend:=

->React
->React Router
->Leaflet (for map)

Backend:-

-> Go (Golang)

Database :-

-> PostgreSQL

Authentication :-

-> Password encrypted using bcrypt
-> Session token used for login

================Setup================

1. Database

Step 1: Create Database
Open terminal and run : psql -U postgres -c "CREATE DATABASE authdb;"
or 
open pgAdmin to create manually
Tables will be created automatically when backend starts.
table :-
Tables (users, sessions, rides) are created automatically on first run.

2. Backend
Step 2: Run Backend

open vscode teriminal cd project file and run main go file.
comment :
   1.cd backend
   2.go mod tidy
   3.go run main.go
Backend will run on:http://localhost:8080
Server starts on http://localhost:8080

3. Frontend
Step 3: Run Frontend
comment :
   1.cd frontend
   2.npm install
   3.npm run dev
Frontend will run on:http://localhost:5173
App starts on http://localhost:5173


 Project structure

rideBooking/
├── backend/
│   ├── database/db.go          # DB init + table creation
│   ├── models/
│   │   ├── user.go             # User + session CRUD, bcrypt helpers
│   │   └── ride.go             # Ride save + fetch
│   └── main.go                 # Routes, auth middleware
└── frontend/
    └── src/
        ├── App.jsx             # Routes + PrivateRoute guard
        ├── main.jsx            # Entry point, BrowserRouter
        ├── services/
        │   └── api.js          # All fetch calls in one place
        └── components/
            ├── LoginSignup/
            │   ├── Loginsignup.jsx   # Register + login form
            │   └── Loginsignup.css
            └── homepage/
                ├── Home.jsx          # Map, geocoding, history
                └── Home.css


============================API=================================

| Method | Path          | Auth | Description                  |
|--------|---------------|------|------------------------------|
| POST   | /api/register | No   | Create account               |
| POST   | /api/login    | No   | Login — returns session token|
| POST   | /api/logout   | Yes  | Invalidate token             |
| POST   | /api/rides    | Yes  | Save a ride                  |
| GET    | /api/rides    | Yes  | Get last 20 rides for user   |
| GET    | /api/health   | No   | Server health check          |


Final Note :-

This project is good for learning:

-> Full stack development
-> API creation in Go
-> React frontend with routing
-> Working with maps and real data
