// package com.krikbuzz.backend.controller;

// import java.security.SecureRandom;
// import java.util.*;
// import org.springframework.beans.factory.ObjectProvider;
// import org.springframework.beans.factory.annotation.Value;
// import org.springframework.http.HttpStatus;
// import org.springframework.jdbc.core.JdbcTemplate;
// import org.springframework.mail.SimpleMailMessage;
// import org.springframework.mail.javamail.JavaMailSender;
// import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
// import org.springframework.web.bind.annotation.*;
// import org.springframework.web.server.ResponseStatusException;

// @RestController
// @RequestMapping("/api/auth")
// public class PasswordController {
//     static final String RULE = "password of 8+ characters with a capital, a small letter, a number and a symbol";

//     static boolean strong(String p) {
//         return p.matches("(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,72}")
//             && p.getBytes(java.nio.charset.StandardCharsets.UTF_8).length <= 72; // BCrypt's limit
//     }

//     private record Reset(String hash, long sentAt, int tries) {}
//     private final Map<String, Reset> codes = new HashMap<>();
//     private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
//     private final JdbcTemplate db;
//     private final ObjectProvider<JavaMailSender> mail;
//     @Value("${spring.mail.username:}") private String from;
//     @Value("${app.origin}") private String origin;

//     PasswordController(JdbcTemplate db, ObjectProvider<JavaMailSender> mail) {
//         this.db = db;
//         this.mail = mail;
//     }

//     @PostMapping("/forgot")
//     public synchronized Object forgot(@RequestBody Map<String, String> b) {
//         String email = b.getOrDefault("email", "").trim().toLowerCase();
//         var old = codes.get(email);
//         // admin password comes from local.properties, so only fans can reset here
//         boolean fan = !db.queryForList("select id from users where email=? and role='fan'", email).isEmpty();
//         if (fan && (old == null || System.currentTimeMillis() - old.sentAt() > 60_000)) {
//             String code = String.format("%06d", new SecureRandom().nextInt(1_000_000));
//             codes.put(email, new Reset(encoder.encode(code), System.currentTimeMillis(), 0));
//             var sender = mail.getIfAvailable();
//             if (sender == null) {
//                 // never write codes to the logs of a deployed server
//                 if (origin.startsWith("http://localhost")) System.out.println("DEV ONLY reset code for " + email + ": " + code);
//                 else System.out.println("Reset mail is not configured: set SPRING_MAIL_HOST, SPRING_MAIL_USERNAME, SPRING_MAIL_PASSWORD");
//             } else try {
//                 var m = new SimpleMailMessage();
//                 m.setFrom(from);
//                 m.setTo(email);
//                 m.setSubject("Krikbuzz password reset code");
//                 m.setText("Your code is " + code + ". It expires in 10 minutes.");
//                 sender.send(m);
//             } catch (org.springframework.mail.MailException e) {
//                 System.out.println("Reset mail failed: " + e.getMessage());
//             }
//         }
//         return Map.of("message", "If this email has a fan account, a code has been sent");
//     }

//     @PostMapping("/reset")
//     public synchronized Object reset(@RequestBody Map<String, String> b) {
//         String email = b.getOrDefault("email", "").trim().toLowerCase(), password = b.getOrDefault("password", "");
//         if (!strong(password)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use a " + RULE);
//         var r = codes.get(email);
//         if (r == null || r.tries() >= 5 || System.currentTimeMillis() - r.sentAt() > 600_000
//                 || !encoder.matches(b.getOrDefault("code", ""), r.hash())) {
//             if (r != null) codes.put(email, new Reset(r.hash(), r.sentAt(), r.tries() + 1));
//             throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid or expired code");
//         }
//         db.update("update users set password=? where email=? and role='fan'", encoder.encode(password), email);
//         codes.remove(email);
//         return Map.of("message", "Password changed. Please sign in.");
//     }
// }


package com.krikbuzz.backend.controller;

import java.security.SecureRandom;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class PasswordController {
    static final String RULE = "password of 8+ characters with a capital, a small letter, a number and a symbol";

    static boolean strong(String p) {
        return p.matches("(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,72}")
            && p.getBytes(java.nio.charset.StandardCharsets.UTF_8).length <= 72; // BCrypt's limit
    }

    private record Reset(String hash, long sentAt, int tries) {}
    private final Map<String, Reset> codes = new HashMap<>();
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    private final JdbcTemplate db;
    @Value("${BREVO_API_KEY:}") private String apiKey;
    @Value("${SENDER_EMAIL:}") private String from;

    PasswordController(JdbcTemplate db) {
        this.db = db;
    }

    @PostMapping("/forgot")
    public synchronized Object forgot(@RequestBody Map<String, String> b) {
        String email = b.getOrDefault("email", "").trim().toLowerCase();
        var old = codes.get(email);
        boolean fan = !db.queryForList("select id from users where email=? and role='fan'", email).isEmpty();
        if (fan && (old == null || System.currentTimeMillis() - old.sentAt() > 60_000)) {
            String code = String.format("%06d", new SecureRandom().nextInt(1_000_000));
            codes.put(email, new Reset(encoder.encode(code), System.currentTimeMillis(), 0));
            try {
                RestClient.create().post()
                    .uri("https://api.brevo.com/v3/smtp/email")
                    .header("api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                        "sender", Map.of("name", "Krikbuzz", "email", from),
                        "to", List.of(Map.of("email", email)),
                        "subject", "Krikbuzz password reset code",
                        "textContent", "Your code is " + code + ". It expires in 10 minutes."))
                    .retrieve()
                    .toBodilessEntity();
                System.out.println("Reset mail accepted by Brevo");
            } catch (org.springframework.web.client.RestClientException e) {
                System.out.println("Reset mail failed: " + e.getMessage());
            }
        }
        return Map.of("message", "If this email has a fan account, a code has been sent");
    }

    @PostMapping("/reset")
    public synchronized Object reset(@RequestBody Map<String, String> b) {
        String email = b.getOrDefault("email", "").trim().toLowerCase(), password = b.getOrDefault("password", "");
        if (!strong(password)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use a " + RULE);
        var r = codes.get(email);
        if (r == null || r.tries() >= 5 || System.currentTimeMillis() - r.sentAt() > 600_000
                || !encoder.matches(b.getOrDefault("code", ""), r.hash())) {
            if (r != null) codes.put(email, new Reset(r.hash(), r.sentAt(), r.tries() + 1));
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid or expired code");
        }
        db.update("update users set password=? where email=? and role='fan'", encoder.encode(password), email);
        codes.remove(email);
        return Map.of("message", "Password changed. Please sign in.");
    }
}
