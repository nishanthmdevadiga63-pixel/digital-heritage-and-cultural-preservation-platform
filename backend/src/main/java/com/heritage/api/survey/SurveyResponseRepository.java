package com.heritage.api.survey;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface SurveyResponseRepository extends JpaRepository<SurveyResponse, Long> {

    List<SurveyResponse> findByPlaceId(String placeId);

    List<SurveyResponse> findAllByOrderByPlaceIdAscIdAsc();

    @Query("select count(r) from SurveyResponse r join r.answers a where key(a) = ?1")
    long countAnswersTo(Long questionId);
}
