package com.datacurator.app.controller;

import com.datacurator.app.dto.JsonValidationRequest;
import com.datacurator.app.dto.JsonValidationResult;
import com.datacurator.app.service.JsonValidationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class JsonValidationController {

    private final JsonValidationService a;

    @Autowired
    public JsonValidationController(JsonValidationService a) {
        this.a = a;
    }

    @PostMapping("/validate")
    public ResponseEntity<JsonValidationResult> validateJson(@RequestBody JsonValidationRequest request) {
        JsonValidationResult result = a.validateJson(request.getJsonData(), request.getJsonSchema());
        return ResponseEntity.ok(result);
    }
}
