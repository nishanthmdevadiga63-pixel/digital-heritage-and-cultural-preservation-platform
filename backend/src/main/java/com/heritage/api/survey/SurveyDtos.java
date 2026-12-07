package com.heritage.api.survey;

import java.util.List;

import com.heritage.api.survey.SurveyTypes.QuestionType;
import com.heritage.api.survey.SurveyTypes.RespondentType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class SurveyDtos {

    private SurveyDtos() {
    }

    public record QuestionRequest(
            @NotBlank @Size(max = 500) String prompt,
            @NotNull QuestionType type,
            @Size(max = 12) List<@NotBlank @Size(max = 200) String> options) {
    }

    public record QuestionResponse(Long id, String prompt, QuestionType type, List<String> options) {

        static QuestionResponse of(SurveyQuestion q) {
            return new QuestionResponse(q.getId(), q.getPrompt(), q.getType(), List.copyOf(q.getOptions()));
        }
    }

    public record Answer(@NotNull Long questionId, @NotBlank @Size(max = 1000) String value) {
    }

    public record Submission(
            @NotNull RespondentType respondentType,
            @NotEmpty @Size(max = 60) List<@NotNull @Valid Answer> answers) {
    }

    public record Receipt(Long id) {
    }

    public record Share(String answer, long count, double percentage) {
    }

    /** For TEXT questions only the number of answers is public. */
    public record QuestionResult(Long id, String prompt, QuestionType type, long answered, Double averageRating,
            List<Share> shares) {
    }

    public record Results(String placeId, long responses, List<QuestionResult> questions) {
    }
}
