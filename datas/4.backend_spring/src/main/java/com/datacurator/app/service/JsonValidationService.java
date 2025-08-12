package com.datacurator.app.service;

import com.datacurator.app.dto.JsonValidationResult;

public interface JsonValidationService {
    JsonValidationResult validateJson(String jsonData, String jsonSchema);
}
