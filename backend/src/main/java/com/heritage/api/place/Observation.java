package com.heritage.api.place;

import java.time.LocalDate;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** One dated, attributed observation of a place's condition. */
@Entity
@Table(name = "observation")
public class Observation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String placeId;

    @Enumerated(EnumType.STRING)
    private ConditionItem item;

    private String note;
    private Integer rating;
    private LocalDate observedOn;
    private String observer;

    protected Observation() {
    }

    Observation(String placeId) {
        this.placeId = placeId;
    }

    void apply(PlaceDtos.ObservationRequest request) {
        item = request.item();
        note = request.note().trim();
        rating = request.rating();
        observedOn = request.observedOn();
        observer = request.observer().trim();
    }

    Long getId() { return id; }
    String getPlaceId() { return placeId; }
    ConditionItem getItem() { return item; }
    String getNote() { return note; }
    Integer getRating() { return rating; }
    LocalDate getObservedOn() { return observedOn; }
    String getObserver() { return observer; }
}
