package com.heritage.api.survey;

import java.nio.charset.StandardCharsets;

import com.heritage.api.survey.SurveyDtos.QuestionRequest;
import com.heritage.api.survey.SurveyDtos.QuestionResponse;
import jakarta.validation.Valid;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
class AdminSurveyController {

    private final SurveyService service;

    AdminSurveyController(SurveyService service) {
        this.service = service;
    }

    @PostMapping("/places/{placeId}/survey/questions")
    @ResponseStatus(HttpStatus.CREATED)
    QuestionResponse addQuestion(@PathVariable String placeId, @Valid @RequestBody QuestionRequest request) {
        return service.addQuestion(placeId, request);
    }

    @DeleteMapping("/survey/questions/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteQuestion(@PathVariable long id, @RequestParam(defaultValue = "false") boolean deleteAnswers) {
        service.deleteQuestion(id, deleteAnswers);
    }

    @DeleteMapping("/survey/responses/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteResponse(@PathVariable long id) {
        service.deleteResponse(id);
    }

    @GetMapping("/survey/export.csv")
    ResponseEntity<byte[]> export() {
        // The leading byte-order mark makes Excel read Kannada text correctly.
        byte[] body = ("﻿" + service.exportCsv()).getBytes(StandardCharsets.UTF_8);
        return ResponseEntity.ok()
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename("survey-responses.csv").build().toString())
                .body(body);
    }
}
