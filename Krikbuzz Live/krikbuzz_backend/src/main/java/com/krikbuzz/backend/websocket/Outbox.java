package com.krikbuzz.backend.websocket;

import java.util.Queue;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.concurrent.Executor;
import java.util.concurrent.atomic.AtomicBoolean;

/** Ordered, non-blocking send queue for one fan, so a slow connection never delays the others. */
class Outbox {
    interface Sink { void send(String text) throws Exception; }
    private final Queue<String> queue = new ConcurrentLinkedQueue<>();
    private final AtomicBoolean draining = new AtomicBoolean();
    private final Executor executor;
    private final Sink sink;
    private final Runnable onError;

    Outbox(Executor executor, Sink sink, Runnable onError) {
        this.executor = executor;
        this.sink = sink;
        this.onError = onError;
    }

    void add(String text) {
        queue.add(text);
        if (draining.compareAndSet(false, true)) executor.execute(this::drain);
    }

    private void drain() {
        try {
            for (String text; (text = queue.poll()) != null; ) sink.send(text);
        } catch (Exception e) {
            queue.clear();
            onError.run();
            return; // stays "draining", so nothing more is sent to a broken connection
        }
        draining.set(false);
        if (!queue.isEmpty() && draining.compareAndSet(false, true)) executor.execute(this::drain);
    }
}
