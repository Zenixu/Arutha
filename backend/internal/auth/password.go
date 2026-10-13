// Package auth menangani hashing password dan token JWT.
package auth

import "golang.org/x/crypto/bcrypt"

// HashPassword meng-hash password memakai bcrypt.
func HashPassword(plain string) (string, error) {
	b, err := bcrypt.GenerateFromPassword([]byte(plain), bcrypt.DefaultCost)
	if err != nil {
		return "", err
	}
	return string(b), nil
}

// CheckPassword membandingkan password dengan hash-nya.
func CheckPassword(hash, plain string) bool {
	return bcrypt.CompareHashAndPassword([]byte(hash), []byte(plain)) == nil
}
