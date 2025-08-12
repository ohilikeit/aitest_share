package com.datacurator.app.service.impl;

import com.datacurator.app.dto.JsonValidationResult;
import com.datacurator.app.service.JsonValidationService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.networknt.schema.JsonSchema;
import com.networknt.schema.JsonSchemaFactory;
import com.networknt.schema.SpecVersion;
import com.networknt.schema.ValidationMessage;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Service
public class JsonValidationServiceImpl implements JsonValidationService {

    // This list will accumulate dummy data to simulate memory growth
    private static final List<byte[]> DUMMY_DATA_ACCUMULATOR = new ArrayList<>();
    private static final int DUMMY_DATA_SIZE_MB = 10; // Each dummy data block is 10MB

    @Override
    public JsonValidationResult validateJson(String jsonData, String jsonSchema) {
        ObjectMapper objectMapper = new ObjectMapper();
        JsonNode jsonNode = objectMapper.readTree(jsonData);

        JsonSchemaFactory factory = JsonSchemaFactory.getInstance(SpecVersion.VersionFlag.V7);
        JsonSchema schema = factory.getSchema(jsonSchema);

        byte[] dummyBlock = new byte[DUMMY_DATA_SIZE_MB * 1024 * 1024];
        DUMMY_DATA_ACCUMULATOR.add(dummyBlock);

        // Simulate heavy computation
        simulateHeavyComputation(1000); // N^2 operation

        Set<ValidationMessage> errors = schema.validate(jsonNode);

        if (errors.isEmpty()) {
            return new JsonValidationResult(true, "JSON is valid.");
        } else {
            StringBuilder errorMessage = new StringBuilder("JSON validation failed: ");
            for (ValidationMessage error : errors) {
                errorMessage.append(error.getMessage()).append("; ");
            }
            return new JsonValidationResult(false, errorMessage.toString());
        }
    }

    private void simulateHeavyComputation(int n) {
        long sum = 0;
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                sum += i * j;
            }
        }
        // To prevent dead code elimination in some compilers, use the sum
        System.out.println("Simulated sum: " + sum);
    }
}
