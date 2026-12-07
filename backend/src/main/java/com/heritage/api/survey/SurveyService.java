package com.heritage.api.survey;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.heritage.api.common.Errors;
import com.heritage.api.place.PlaceService;
import com.heritage.api.survey.SurveyDtos.Answer;
import com.heritage.api.survey.SurveyDtos.QuestionRequest;
import com.heritage.api.survey.SurveyDtos.QuestionResponse;
import com.heritage.api.survey.SurveyDtos.QuestionResult;
import com.heritage.api.survey.SurveyDtos.Results;
import com.heritage.api.survey.SurveyDtos.Share;
import com.heritage.api.survey.SurveyDtos.Submission;
import com.heritage.api.survey.SurveyTypes.QuestionType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class SurveyService {

    private static final List<String> RATINGS = List.of("1", "2", "3", "4", "5");

    private final SurveyQuestionRepository questions;
    private final SurveyResponseRepository responses;
    private final PlaceService places;

    SurveyService(SurveyQuestionRepository questions, SurveyResponseRepository responses, PlaceService places) {
        this.questions = questions;
        this.responses = responses;
        this.places = places;
    }

    public List<QuestionResponse> questions(String placeId) {
        places.requireExists(placeId);
        return questions.findByPlaceIdOrderBySortOrderAscIdAsc(placeId).stream().map(QuestionResponse::of).toList();
    }

    @Transactional
    public QuestionResponse addQuestion(String placeId, QuestionRequest request) {
        places.requireExists(placeId);
        List<String> options = request.options() == null ? List.of()
                : request.options().stream().map(String::trim).toList();
        if (request.type() == QuestionType.CHOICE) {
            if (options.size() < 2 || new HashSet<>(options).size() != options.size()) {
                throw Errors.badRequest("A choice question needs at least two different options.");
            }
        }
        else if (!options.isEmpty()) {
            throw Errors.badRequest("Only choice questions have options.");
        }
        SurveyQuestion question = new SurveyQuestion(placeId, questions.nextSortOrder(placeId),
                request.prompt().trim(), request.type(), options);
        return QuestionResponse.of(questions.save(question));
    }

    /** Deleting a question also deletes its answers, so that must be asked for explicitly. */
    @Transactional
    public void deleteQuestion(long id, boolean deleteAnswers) {
        SurveyQuestion question = questions.findById(id)
                .orElseThrow(() -> Errors.notFound("No question with id " + id));
        long answered = responses.countAnswersTo(id);
        if (answered > 0 && !deleteAnswers) {
            throw Errors.conflict("This question has " + answered
                    + " answers. Export them first, then delete with deleteAnswers=true.");
        }
        questions.delete(question);
    }

    @Transactional
    public Long submit(String placeId, Submission submission) {
        places.requireExists(placeId);
        Map<Long, SurveyQuestion> known = questions.findByPlaceIdOrderBySortOrderAscIdAsc(placeId).stream()
                .collect(Collectors.toMap(SurveyQuestion::getId, Function.identity()));
        Map<Long, String> answers = new LinkedHashMap<>();
        for (Answer answer : submission.answers()) {
            SurveyQuestion question = known.get(answer.questionId());
            if (question == null) {
                throw Errors.badRequest("Question " + answer.questionId() + " does not belong to this place.");
            }
            String value = answer.value().trim();
            boolean valid = switch (question.getType()) {
                case CHOICE -> question.getOptions().contains(value);
                case RATING -> RATINGS.contains(value);
                case TEXT -> true;
            };
            if (!valid) {
                throw Errors.badRequest("Invalid answer for question " + question.getId() + ".");
            }
            if (answers.put(question.getId(), value) != null) {
                throw Errors.badRequest("Question " + question.getId() + " is answered twice.");
            }
        }
        return responses.save(new SurveyResponse(placeId, submission.respondentType(), answers)).getId();
    }

    @Transactional
    public void deleteResponse(long id) {
        SurveyResponse response = responses.findById(id)
                .orElseThrow(() -> Errors.notFound("No response with id " + id));
        responses.delete(response);
    }

    /** Percentage = answers in a category / total answers to that question x 100. */
    public Results results(String placeId) {
        places.requireExists(placeId);
        List<SurveyResponse> all = responses.findByPlaceId(placeId);
        List<QuestionResult> results = questions.findByPlaceIdOrderBySortOrderAscIdAsc(placeId).stream()
                .map(question -> summarise(question,
                        all.stream().map(r -> r.getAnswers().get(question.getId())).filter(Objects::nonNull).toList()))
                .toList();
        return new Results(placeId, all.size(), results);
    }

    private QuestionResult summarise(SurveyQuestion question, List<String> values) {
        List<String> categories = switch (question.getType()) {
            case CHOICE -> question.getOptions();
            case RATING -> RATINGS;
            case TEXT -> List.of();
        };
        List<Share> shares = new ArrayList<>();
        for (String category : categories) {
            long count = values.stream().filter(category::equals).count();
            shares.add(new Share(category, count, values.isEmpty() ? 0 : oneDecimal(100.0 * count / values.size())));
        }
        Double average = question.getType() == QuestionType.RATING && !values.isEmpty()
                ? oneDecimal(values.stream().mapToInt(Integer::parseInt).average().orElse(0))
                : null;
        return new QuestionResult(question.getId(), question.getPrompt(), question.getType(), values.size(), average,
                shares);
    }

    private static double oneDecimal(double value) {
        return Math.round(value * 10) / 10.0;
    }

    /** Every answer as CSV, for backup and analysis. */
    public String exportCsv() {
        Map<Long, String> prompts = questions.findAll().stream()
                .collect(Collectors.toMap(SurveyQuestion::getId, SurveyQuestion::getPrompt));
        StringBuilder csv = new StringBuilder("response_id,submitted_at,place,respondent_type,question_id,question,answer\r\n");
        for (SurveyResponse response : responses.findAllByOrderByPlaceIdAscIdAsc()) {
            response.getAnswers().forEach((questionId, answer) -> csv.append(String.join(",",
                    cell(response.getId()), cell(response.getSubmittedAt()), cell(response.getPlaceId()),
                    cell(response.getRespondentType()), cell(questionId), cell(prompts.get(questionId)), cell(answer)))
                    .append("\r\n"));
        }
        return csv.toString();
    }

    /** Quotes a value, and stops spreadsheet programs from running it as a formula. */
    static String cell(Object value) {
        String text = String.valueOf(value);
        if (!text.isEmpty() && "=+-@\t\r".indexOf(text.charAt(0)) >= 0) {
            text = "'" + text;
        }
        return '"' + text.replace("\"", "\"\"") + '"';
    }
}
