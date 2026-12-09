package pe.cibertec.meteoro.ai.client;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

@Component
public class OllamaClient {

    private final RestClient restClient;

    public OllamaClient(
            @Value("${app.ollama.base-url:http://localhost:11434}") String baseUrl
    ) {
        // Build the client directly so the application does not depend on
        // an auto-configured RestClient.Builder bean.
        this.restClient = RestClient.builder()
                .baseUrl(baseUrl)
                .build();
    }

    /**
     * Sends a non-streaming chat request and returns the assistant message content.
     */
    @SuppressWarnings("unchecked")
    public String chatJson(String model, String systemPrompt, String userPrompt) {
        Map<String, Object> request = Map.of(
                "model", model,
                "messages", List.of(
                        Map.of("role", "system", "content", systemPrompt),
                        Map.of("role", "user", "content", userPrompt)
                ),
                "stream", false,
                "format", "json",
                "options", Map.of("temperature", 0.1)
        );

        Map<String, Object> response = restClient.post()
                .uri("/api/chat")
                .contentType(MediaType.APPLICATION_JSON)
                .accept(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(Map.class);

        if (response == null) {
            throw new IllegalStateException("Ollama devolvió una respuesta vacía");
        }

        Object messageObject = response.get("message");
        if (!(messageObject instanceof Map<?, ?> message)) {
            throw new IllegalStateException("La respuesta de Ollama no contiene el objeto message");
        }

        Object content = message.get("content");
        if (!(content instanceof String text) || text.isBlank()) {
            throw new IllegalStateException("Ollama devolvió el contenido vacío");
        }

        return text;
    }
}
