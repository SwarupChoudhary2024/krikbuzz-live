package com.krikbuzz.backend.service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import tools.jackson.databind.json.JsonMapper;

@Service
public class AiService {
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(2)).build();
    private final JsonMapper json;
    private final String url, key, model;

    AiService(JsonMapper json,
              @Value("${app.llm.url}") String url,
              @Value("${app.llm.key}") String key,
              @Value("${app.llm.model}") String model) {
        this.json = json;
        this.url = url;
        this.key = key;
        this.model = model;
    }

    private volatile long pausedUntil;

    public Optional<String> complete(String system, String user) {
        // after a 429, don't send requests that are certain to fail
        if (key.isBlank() || System.currentTimeMillis() < pausedUntil) return Optional.empty();
        try {
            var body = Map.of(
                "model", model,
                "temperature", 0.3,
                "max_tokens", 800,
                "reasoning_effort", "low",
                "messages", List.of(
                    Map.of("role", "system", "content", system),
                    Map.of("role", "user", "content", user)));

            var req = HttpRequest.newBuilder(URI.create(url))
                .timeout(Duration.ofSeconds(4))
                .header("Authorization", "Bearer " + key)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body)))
                .build();

            var res = http.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() == 429) {
                long seconds = res.headers().firstValue("retry-after").map(AiService::seconds).orElse(10L);
                pausedUntil = System.currentTimeMillis() + seconds * 1000;
                System.out.println("AI rate limit reached, pausing for " + seconds + "s");
                return Optional.empty();
            }
            if (res.statusCode() != 200) {
                System.out.println("AI error " + res.statusCode() + ": " + res.body());
                return Optional.empty();
            }
            return Optional.of(json.readTree(res.body()).at("/choices/0/message/content").asString().trim())
                .filter(s -> !s.isEmpty());
        } catch (Exception e) {
            System.out.println("AI call failed: " + e.getMessage());
            return Optional.empty();
        }
    }

    private static long seconds(String header) {
        try { return (long) Math.ceil(Double.parseDouble(header)); }
        catch (NumberFormatException e) { return 10; }
    }
}
