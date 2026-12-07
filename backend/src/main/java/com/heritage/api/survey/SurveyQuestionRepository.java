package com.heritage.api.survey;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface SurveyQuestionRepository extends JpaRepository<SurveyQuestion, Long> {

    List<SurveyQuestion> findByPlaceIdOrderBySortOrderAscIdAsc(String placeId);

    @Query("select coalesce(max(q.sortOrder), -1) + 1 from SurveyQuestion q where q.placeId = ?1")
    int nextSortOrder(String placeId);
}
