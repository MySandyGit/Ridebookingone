package main

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"simple-auth-backend/database"
	"simple-auth-backend/models"
	"strings"

	"github.com/gorilla/handlers"
	"github.com/gorilla/mux"
)

func enableCORS(router *mux.Router) http.Handler {
	headers := handlers.AllowedHeaders([]string{"X-Requested-With", "Content-Type", "Authorization"})
	methods := handlers.AllowedMethods([]string{"GET", "POST", "PUT", "DELETE", "OPTIONS"})

	// Always allow local dev origins
	allowedOrigins := []string{"http://localhost:5173", "http://localhost:3000"}

	// Add deployed frontend URL from env var (set this on Render)
	frontendURL := os.Getenv("FRONTEND_URL")
	if frontendURL != "" {
		allowedOrigins = append(allowedOrigins, frontendURL)
	}

	// TEMPORARY DEBUG LOGGING — remove once CORS is confirmed working
	fmt.Printf("🔍 CORS DEBUG: FRONTEND_URL env var = %q\n", frontendURL)
	fmt.Printf("🔍 CORS DEBUG: allowedOrigins = %v\n", allowedOrigins)

	origins := handlers.AllowedOrigins(allowedOrigins)

	corsHandler := handlers.CORS(headers, methods, origins)(router)

	// Wrap again to log every incoming request's Origin header
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		fmt.Printf("🔍 CORS DEBUG: incoming request Origin header = %q, path = %s, method = %s\n",
			r.Header.Get("Origin"), r.URL.Path, r.Method)
		corsHandler.ServeHTTP(w, r)
	})
}

// authMiddleware checks for a valid session token in the Authorization header
func authMiddleware(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		authHeader := r.Header.Get("Authorization")
		if authHeader == "" {
			http.Error(w, "Unauthorized", http.StatusUnauthorized)
			return
		}

		// Expecting "Bearer <token>"
		parts := strings.SplitN(authHeader, " ", 2)
		if len(parts) != 2 || parts[0] != "Bearer" {
			http.Error(w, "Unauthorized", http.StatusUnauthorized)
			return
		}

		token := parts[1]
		userID, err := models.ValidateSession(token)
		if err != nil || userID == 0 {
			http.Error(w, "Unauthorized", http.StatusUnauthorized)
			return
		}

		next(w, r)
	}
}

func registerHandler(w http.ResponseWriter, r *http.Request) {
	var req models.RegisterRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	if req.Email == "" || req.Password == "" || req.Username == "" {
		http.Error(w, "All fields are required", http.StatusBadRequest)
		return
	}

	userID, err := models.CreateUser(req.Username, req.Email, req.Password)
	if err != nil {
		http.Error(w, "Username or email already exists", http.StatusConflict)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(models.Response{
		Message: "User registered successfully",
		Data:    map[string]int{"user_id": userID},
	})
}

func loginHandler(w http.ResponseWriter, r *http.Request) {
	var req models.LoginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	// Requirement says email + password auth
	user, err := models.GetUserByEmail(req.Email)
	if err != nil {
		http.Error(w, "Database error", http.StatusInternalServerError)
		return
	}
	if user == nil {
		http.Error(w, "Invalid credentials", http.StatusUnauthorized)
		return
	}

	if !models.CheckPassword(user, req.Password) {
		http.Error(w, "Invalid credentials", http.StatusUnauthorized)
		return
	}

	// Create a session token for this user
	token, err := models.CreateSession(user.ID)
	if err != nil {
		http.Error(w, "Could not create session", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(models.Response{
		Message: "Login successful",
		Data: map[string]interface{}{
			"token":    token,
			"user_id":  user.ID,
			"username": user.Username,
			"email":    user.Email,
		},
	})
}

func logoutHandler(w http.ResponseWriter, r *http.Request) {
	authHeader := r.Header.Get("Authorization")
	parts := strings.SplitN(authHeader, " ", 2)
	if len(parts) == 2 {
		models.DeleteSession(parts[1])
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(models.Response{Message: "Logged out"})
}

func healthCheckHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{
		"status":  "healthy",
		"message": "Server is running",
	})
}

func main() {
	database.InitDB()
	defer database.CloseDB()

	router := mux.NewRouter()

	// Public routes
	router.HandleFunc("/api/health", healthCheckHandler).Methods("GET")
	router.HandleFunc("/api/register", registerHandler).Methods("POST", "OPTIONS")
	router.HandleFunc("/api/login", loginHandler).Methods("POST", "OPTIONS")

	// Protected routes — require a valid session token
	router.HandleFunc("/api/logout", authMiddleware(logoutHandler)).Methods("POST", "OPTIONS")

	// Render sets PORT automatically; fall back to 8080 for local dev
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	fmt.Printf("\n🚀 Server starting on port %s\n", port)
	fmt.Println("📝 Available endpoints:")
	fmt.Println("   POST /api/register")
	fmt.Println("   POST /api/login")
	fmt.Println("   POST /api/logout  (auth required)")
	fmt.Println("   GET  /api/health")
	fmt.Println("\n⚠️  Press Ctrl+C to stop\n")

	log.Fatal(http.ListenAndServe(":"+port, enableCORS(router)))
}
