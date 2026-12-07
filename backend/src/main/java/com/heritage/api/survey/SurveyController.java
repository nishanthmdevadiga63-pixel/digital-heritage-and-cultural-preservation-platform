package com.heritage.api.survey;

import java.util.List;

import com.heritage.api.survey.SurveyDtos.QuestionResponse;
import com.heritage.api.survey.SurveyDtos.Receipt;
import com.heritage.api.survey.SurveyDtos.Results;
import com.heritage.api.survey.SurveyDtos.Submission;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/places/{placeId}/survey")
class SurveyController {

    private final SurveyService service;

    SurveyController(SurveyService service) {
        this.service = service;
    }

    @GetMapping
    List<QuestionResponse> questions(@PathVariable String placeId) {
        return service.questions(placeId);
    }

    @PostMapping("/responses")
    @ResponseStatus(HttpStatus.CREATED)
    Receipt submit(@PathVariable String placeId, @Valid @RequestBody Submission submission) {
        return new Receipt(service.submit(placeId, submission));
    }

    @GetMapping("/results")
    Results results(@PathVariable String placeId) {
        return service.results(placeId);
    }
}
