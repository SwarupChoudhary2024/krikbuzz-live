package com.krikbuzz.backend.security;

import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
@org.springframework.stereotype.Component
public class TokenService {
    public record User(long id, String name, String role) {}
    private final JdbcTemplate db; private final byte[] secret;
    TokenService(JdbcTemplate db, @Value("${app.secret}") String secret) { this.db = db; this.secret = secret.getBytes(); }

    private String sign(String data) {
        try {
            var mac = javax.crypto.Mac.getInstance("HmacSHA256");
            mac.init(new javax.crypto.spec.SecretKeySpec(secret, "HmacSHA256"));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(mac.doFinal(data.getBytes()));
        } catch (java.security.GeneralSecurityException e) { throw new IllegalStateException(e); }
    }
    /** The password hash is part of the signature, so changing the password ends old sessions. */
    public String issue(long id) {
        String data = id + "." + (System.currentTimeMillis() + 86_400_000);
        return data + "." + sign(data + "." + passwordHash(id));
    }
    public User require(String header) {
        var p = header == null ? new String[0] : header.replace("Bearer ", "").split("\\.");
        if (p.length == 3 && p[0].matches("\\d{1,18}") && p[1].matches("\\d{1,18}")
                && Long.parseLong(p[1]) > System.currentTimeMillis()) {
            long id = Long.parseLong(p[0]);
            String hash = passwordHash(id);
            if (hash != null && java.security.MessageDigest.isEqual(sign(p[0] + "." + p[1] + "." + hash).getBytes(), p[2].getBytes()))
                return db.queryForObject("select id,name,role from users where id=?",
                    (r, i) -> new User(r.getLong(1), r.getString(2), r.getString(3)), id);
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please log in");
    }
    private String passwordHash(long id) {
        var rows = db.queryForList("select password from users where id=?", String.class, id);
        return rows.isEmpty() ? null : rows.get(0);
    }
}
