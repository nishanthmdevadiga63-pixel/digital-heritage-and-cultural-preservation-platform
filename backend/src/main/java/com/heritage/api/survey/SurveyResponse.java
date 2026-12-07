package com.heritage.api.survey;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

import com.heritage.api.survey.SurveyTypes.RespondentType;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapKeyColumn;
import jakarta.persistence.Table;
import org.hibernate.annotations.BatchSize;

/** One person's filled-in questionnaire for one place. */
@Entity
@Table(name = "survey_response")
public class SurveyResponse {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String placeId;

    @Enumerated(EnumType.STRING)
    private RespondentType respondentType;

    private Instant submittedAt;

    /** Question id to answer. */
    @ElementCollection
    @CollectionTable(name = "survey_answer", joinColumns = @JoinColumn(name = "response_id"))
    @MapKeyColumn(name = "question_id")
    @Column(name = "answer")
    @BatchSize(size = 200)
    private Map<Long, String> answers = new LinkedHashMap<>();

    protected SurveyResponse() {
    }

    SurveyResponse(String placeId, RespondentType respondentType, Map<Long, String> answers) {
        this.placeId = placeId;
        this.respondentType = respondentType;
        this.submittedAt = Instant.now();
        this.answers.putAll(answers);
    }

    Long getId() { return id; }
    String getPlaceId() { return placeId; }
    RespondentType getRespondentType() { return respondentType; }
    Instant getSubmittedAt() { return submittedAt; }
    Map<Long, String> getAnswers() { return answers; }
}
