package models

import (
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"simple-auth-backend/database"

	"golang.org/x/crypto/bcrypt"
)

type User struct {
	ID       int    `json:"id"`
	Username string `json:"username"`
	Email    string `json:"email"`
	Password string `json:"password,omitempty"`
}

// LoginRequest now uses email, per the project requirements
type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type RegisterRequest struct {
	Username string `json:"username"`
	Email    string `json:"email"`
	Password string `json:"password"`
}

type Response struct {
	Message string      `json:"message"`
	Data    interface{} `json:"data,omitempty"`
}

func CreateUser(username, email, password string) (int, error) {
	hashed, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return 0, err
	}

	var userID int
	query := "INSERT INTO users (username, email, password) VALUES ($1, $2, $3) RETURNING id"
	err = database.DB.QueryRow(query, username, email, string(hashed)).Scan(&userID)
	return userID, err
}

// GetUserByEmail looks up a user by their email address
func GetUserByEmail(email string) (*User, error) {
	user := &User{}
	query := "SELECT id, username, email, password FROM users WHERE email = $1"
	err := database.DB.QueryRow(query, email).Scan(&user.ID, &user.Username, &user.Email, &user.Password)
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, nil
		}
		return nil, err
	}
	return user, nil
}

func CheckPassword(user *User, password string) bool {
	return bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(password)) == nil
}

// CreateSession generates a random token and stores it in the sessions table
func CreateSession(userID int) (string, error) {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	token := hex.EncodeToString(b)

	_, err := database.DB.Exec(
		"INSERT INTO sessions (token, user_id) VALUES ($1, $2)",
		token, userID,
	)
	if err != nil {
		return "", err
	}
	return token, nil
}

// ValidateSession checks if a token exists and returns the associated user ID
func ValidateSession(token string) (int, error) {
	var userID int
	err := database.DB.QueryRow(
		"SELECT user_id FROM sessions WHERE token = $1", token,
	).Scan(&userID)
	if err != nil {
		if err == sql.ErrNoRows {
			return 0, nil
		}
		return 0, err
	}
	return userID, nil
}

// DeleteSession removes a token on logout
func DeleteSession(token string) {
	database.DB.Exec("DELETE FROM sessions WHERE token = $1", token)
}
