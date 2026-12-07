package com.heritage.api.survey;

import java.util.ArrayList;
import java.util.List;

import com.heritage.api.survey.SurveyTypes.QuestionType;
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
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import org.hibernate.annotations.BatchSize;

@Entity
@Table(name = "survey_question")
public class SurveyQuestion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String placeId;
    private int sortOrder;
    private String prompt;

    @Enumerated(EnumType.STRING)
    private QuestionType type;

    @ElementCollection
    @CollectionTable(name = "survey_option", joinColumns = @JoinColumn(name = "question_id"))
    @OrderColumn(name = "position")
    @Column(name = "label")
    @BatchSize(size = 50)
    private List<String> options = new ArrayList<>();

    protected SurveyQuestion() {
    }

    SurveyQuestion(String placeId, int sortOrder, String prompt, QuestionType type, List<String> options) {
        this.placeId = placeId;
        this.sortOrder = sortOrder;
        this.prompt = prompt;
        this.type = type;
        this.options.addAll(options);
    }

    Long getId() { return id; }
    String getPlaceId() { return placeId; }
    int getSortOrder() { return sortOrder; }
    String getPrompt() { return prompt; }
    QuestionType getType() { return type; }
    List<String> getOptions() { return options; }
}
