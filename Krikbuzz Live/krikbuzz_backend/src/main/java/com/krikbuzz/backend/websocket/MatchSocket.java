package com.krikbuzz.backend.websocket;

import java.util.*;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.springframework.beans.factory.annotation.Value;
import com.krikbuzz.backend.security.TokenService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.*;
import org.springframework.web.socket.config.annotation.*;
import tools.jackson.databind.json.JsonMapper;

@org.springframework.context.annotation.Configuration
@EnableWebSocket
public class MatchSocket extends TextWebSocketHandler implements WebSocketConfigurer {
    private final Map<String, Outbox> fans = new HashMap<>();
    private final ExecutorService senders = Executors.newCachedThreadPool();
    private final JdbcTemplate db; private final JsonMapper json; private final String origin;
    private final TokenService tokens;
    static final int MAX_REPLAY = 300;
    private volatile long lastPoll;
    MatchSocket(JdbcTemplate db, JsonMapper json, TokenService tokens, @Value("${app.origin}") String origin) {
        this.db = db; this.json = json; this.tokens = tokens; this.origin = origin;
    }

    /** True while someone is following the match, by socket or by polling. */
    public synchronized boolean watched() { return !fans.isEmpty() || System.currentTimeMillis() - lastPoll < 10_000; }
    public void polled() { lastPoll = System.currentTimeMillis(); }

    public void registerWebSocketHandlers(WebSocketHandlerRegistry r) { r.addHandler(this, "/ws").setAllowedOrigins(origin); }

    public List<Map<String, Object>> since(long seq) {
        var rows = db.queryForList("select b.seq,b.game,b.innings,b.over_no as `over`,"
            + "(select count(*) from balls p where p.game=b.game and p.innings=b.innings and p.over_no=b.over_no and p.legal and p.seq<b.seq)+1 as ball,"
            + "b.runs,b.legal,b.wicket,b.batter,b.bowler,b.commentary,b.extra from balls b where b.seq>? order by b.seq desc limit " + MAX_REPLAY, seq);
        Collections.reverse(rows); // newest MAX_REPLAY only, oldest first
        rows.forEach(b -> b.put("type", "ball"));
        return rows;
    }
    // The first message must be the login token. It is not put in the URL, which servers log.
    // synchronized with broadcast, so missed balls are always queued before live ones
    @Override protected synchronized void handleTextMessage(WebSocketSession s, TextMessage message) {
        if (fans.containsKey(s.getId())) return;
        var query = org.springframework.web.util.UriComponentsBuilder.fromUri(s.getUri()).build().getQueryParams();
        if (!"demo".equals(query.getFirst("matchId"))) { close(s, CloseStatus.POLICY_VIOLATION); return; }
        try {
            tokens.require(message.getPayload());
        } catch (org.springframework.web.server.ResponseStatusException e) {
            close(s, new CloseStatus(4401, "Please log in"));
            return;
        }
        long since;
        try { since = Long.parseLong(Objects.toString(query.getFirst("since"), "0")); }
        catch (NumberFormatException e) { since = 0; }
        var fan = new Outbox(senders, text -> s.sendMessage(new TextMessage(text)), () -> close(s, CloseStatus.SERVER_ERROR));
        since(since).forEach(b -> fan.add(json.writeValueAsString(b)));
        fan.add(json.writeValueAsString(Map.of("type", "ready")));
        fans.put(s.getId(), fan);
    }
    @Override public synchronized void afterConnectionClosed(WebSocketSession s, CloseStatus c) { fans.remove(s.getId()); }
    public synchronized void broadcast(Object message) {
        String text = json.writeValueAsString(message); // serialised once for everyone
        fans.values().forEach(f -> f.add(text));
    }
    private static void close(WebSocketSession s, CloseStatus status) {
        try { s.close(status); } catch (Exception ignored) { }
    }
}
