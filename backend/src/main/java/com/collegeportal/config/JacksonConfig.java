package com.collegeportal.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

@Configuration
public class JacksonConfig {

    @Bean
    @Primary
    public ObjectMapper objectMapper() {
        ObjectMapper mapper = new ObjectMapper();
        mapper.registerModule(new JavaTimeModule());
        mapper.disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
        mapper.disable(SerializationFeature.FAIL_ON_EMPTY_BEANS);

        // Handle Hibernate lazy-loading proxy objects safely
        try {
            Class<?> hibernateModule = Class.forName("com.fasterxml.jackson.datatype.hibernate6.Hibernate6Module");
            Object module = hibernateModule.getDeclaredConstructor().newInstance();
            mapper.registerModule((com.fasterxml.jackson.databind.Module) module);
        } catch (Exception ignored) {
            // Hibernate6Module not available — that's fine, @JsonIgnoreProperties handles it
        }

        return mapper;
    }
}
