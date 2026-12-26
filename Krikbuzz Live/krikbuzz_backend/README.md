# Krikbuzz Live backend

Java 17, Spring Boot, WebSocket, MySQL. See the [project README](../README.md) for setup, deployment and design notes.

Copy `local.properties.example` to `local.properties`, fill in your values, then run `KrikbuzzBackendApplication`.

Fan and admin roles are checked on the server in `ApiController`; Spring Security handles CORS only.
