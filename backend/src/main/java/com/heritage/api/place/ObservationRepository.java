package com.heritage.api.place;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ObservationRepository extends JpaRepository<Observation, Long> {

    List<Observation> findByPlaceIdInOrderByObservedOnDescIdDesc(Collection<String> placeIds);
}
