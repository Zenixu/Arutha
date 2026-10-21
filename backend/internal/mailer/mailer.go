package mailer

import (
	"crypto/tls"
	"fmt"
	"log"
	"net"
	"net/smtp"
	"strings"

	"github.com/aruthtale/arutha/backend/internal/config"
)

// KirimEmailReset mengirimkan tautan reset kata sandi ke email pengguna.
// Jika SMTP_HOST belum disetel, tautan akan dicatat ke log (mode dev/simulasi).
func KirimEmailReset(cfg *config.Config, toEmail, resetURL string) error {
	if cfg.SMTPHost == "" {
		log.Printf("\n[MAILER DEV] =========================================")
		log.Printf("[MAILER DEV] Email Tujuan: %s", toEmail)
		log.Printf("[MAILER DEV] Tautan Reset: %s", resetURL)
		log.Printf("[MAILER DEV] =========================================\n")
		return nil
	}

	subject := "Reset Kata Sandi Arutha"
	body := fmt.Sprintf(`Halo,

Kami menerima permintaan untuk mereset kata sandi akun Arutha Anda.
Silakan klik tautan di bawah ini untuk membuat kata sandi baru (tautan berlaku selama 30 menit):

%s

Jika Anda tidak pernah meminta reset kata sandi, abaikan email ini dengan aman.

Salam,
Tim Arutha`, resetURL)

	msg := fmt.Sprintf("From: %s\r\nTo: %s\r\nSubject: %s\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n%s",
		cfg.SMTPFrom, toEmail, subject, body)

	addr := fmt.Sprintf("%s:%s", cfg.SMTPHost, cfg.SMTPPort)
	var auth smtp.Auth
	if cfg.SMTPUser != "" && cfg.SMTPPass != "" {
		auth = smtp.PlainAuth("", cfg.SMTPUser, cfg.SMTPPass, cfg.SMTPHost)
	}

	host, _, err := net.SplitHostPort(addr)
	if err != nil {
		host = cfg.SMTPHost
	}

	client, err := smtp.Dial(addr)
	if err != nil {
		return fmt.Errorf("gagal terhubung ke SMTP server: %w", err)
	}
	defer client.Close()

	if ok, _ := client.Extension("STARTTLS"); ok {
		tlsConfig := &tls.Config{ServerName: host}
		if err = client.StartTLS(tlsConfig); err != nil {
			return fmt.Errorf("gagal STARTTLS: %w", err)
		}
	}

	if auth != nil {
		if ok, _ := client.Extension("AUTH"); ok {
			if err = client.Auth(auth); err != nil {
				return fmt.Errorf("gagal autentikasi SMTP: %w", err)
			}
		}
	}

	fromAddr := cfg.SMTPFrom
	if strings.Contains(fromAddr, "<") && strings.Contains(fromAddr, ">") {
		start := strings.Index(fromAddr, "<") + 1
		end := strings.Index(fromAddr, ">")
		fromAddr = fromAddr[start:end]
	}

	if err = client.Mail(fromAddr); err != nil {
		return err
	}
	if err = client.Rcpt(toEmail); err != nil {
		return err
	}
	w, err := client.Data()
	if err != nil {
		return err
	}
	if _, err = w.Write([]byte(msg)); err != nil {
		return err
	}
	return w.Close()
}
