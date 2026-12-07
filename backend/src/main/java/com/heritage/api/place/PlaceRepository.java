package com.heritage.api.place;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface PlaceRepository extends JpaRepository<Place, String> {

    List<Place> findAllByOrderBySortOrderAscNameAsc();

    @Query("select coalesce(max(p.sortOrder), -1) + 1 from Place p")
    int nextSortOrder();
}
