package com.heritage.api.place;

import java.util.ArrayList;
import java.util.List;

import com.heritage.api.place.PlaceParts.Coordinates;
import com.heritage.api.place.PlaceParts.HistoryEntry;
import com.heritage.api.place.PlaceParts.Image;
import com.heritage.api.place.PlaceParts.Source;
import com.heritage.api.place.PlaceParts.TeamVisit;
import com.heritage.api.place.PlaceParts.VisitInfo;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import org.hibernate.annotations.BatchSize;

@Entity
@Table(name = "place")
public class Place {

    @Id
    private String id;

    private String name;
    private String nameKn;
    private String categoryId;
    private String districtId;
    private String districtConflict;
    private String eraId;
    private String periodLabel;
    private Integer builtFrom;
    private Integer builtTo;
    @Enumerated(EnumType.STRING)
    private Protection protection = Protection.NOT_STATED;
    private boolean unesco;
    private String town;
    private String wikipediaUrl;
    private String wikidataId;
    private boolean featured;
    private String summary;
    private String architecture;
    private String environment;
    private int sortOrder;

    @Embedded
    private Coordinates coordinates;

    @Embedded
    private VisitInfo visit;

    @Embedded
    private TeamVisit teamVisit;

    @ElementCollection
    @CollectionTable(name = "place_dynasty", joinColumns = @JoinColumn(name = "place_id"))
    @OrderColumn(name = "position")
    @Column(name = "dynasty_id")
    @BatchSize(size = 50)
    private List<String> dynasties = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "history_entry", joinColumns = @JoinColumn(name = "place_id"))
    @OrderColumn(name = "position")
    @BatchSize(size = 50)
    private List<HistoryEntry> history = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "culture_note", joinColumns = @JoinColumn(name = "place_id"))
    @OrderColumn(name = "position")
    @Column(name = "description")
    @BatchSize(size = 50)
    private List<String> culture = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "place_image", joinColumns = @JoinColumn(name = "place_id"))
    @OrderColumn(name = "position")
    @BatchSize(size = 50)
    private List<Image> images = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "place_source", joinColumns = @JoinColumn(name = "place_id"))
    @OrderColumn(name = "position")
    @BatchSize(size = 50)
    private List<Source> sources = new ArrayList<>();

    protected Place() {
    }

    Place(String id, int sortOrder) {
        this.id = id;
        this.sortOrder = sortOrder;
    }

    /** Replaces everything an editor can change. */
    void apply(PlaceDtos.PlaceRequest request) {
        name = request.name().trim();
        nameKn = blankToNull(request.nameKn());
        categoryId = request.categoryId();
        districtId = request.districtId();
        districtConflict = blankToNull(request.districtConflict());
        eraId = blankToNull(request.eraId());
        periodLabel = blankToNull(request.periodLabel());
        builtFrom = request.builtFrom();
        builtTo = request.builtTo();
        protection = request.protection() == null ? Protection.NOT_STATED : request.protection();
        unesco = protection == Protection.UNESCO_WORLD_HERITAGE;
        town = blankToNull(request.town());
        wikipediaUrl = blankToNull(request.wikipediaUrl());
        wikidataId = blankToNull(request.wikidataId());
        featured = Boolean.TRUE.equals(request.featured());
        replace(dynasties, request.dynasties() == null ? List.of() : request.dynasties());
        summary = request.summary().trim();
        architecture = blankToNull(request.architecture());
        environment = blankToNull(request.environment());
        coordinates = request.coordinates();
        visit = request.visit();
        TeamVisit sent = request.teamVisit();
        // Public answers leave the team photo out, so an edit without one keeps the photo on file.
        teamVisit = sent != null && sent.photo() == null && teamVisit != null
                ? new TeamVisit(sent.date(), sent.time(), sent.latitude(), sent.longitude(), teamVisit.photo())
                : sent;
        replace(history, request.history());
        replace(culture, request.culture());
        replace(images, request.images());
        replace(sources, request.sources());
    }

    private static <T> void replace(List<T> current, List<T> next) {
        current.clear();
        current.addAll(next);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    String getId() { return id; }
    String getName() { return name; }
    String getNameKn() { return nameKn; }
    String getCategoryId() { return categoryId; }
    String getDistrictId() { return districtId; }
    String getDistrictConflict() { return districtConflict; }
    String getEraId() { return eraId; }
    String getPeriodLabel() { return periodLabel; }
    Integer getBuiltFrom() { return builtFrom; }
    Integer getBuiltTo() { return builtTo; }
    Protection getProtection() { return protection; }
    boolean isUnesco() { return unesco; }
    String getTown() { return town; }
    String getWikipediaUrl() { return wikipediaUrl; }
    String getWikidataId() { return wikidataId; }
    boolean isFeatured() { return featured; }
    List<String> getDynasties() { return dynasties; }
    String getSummary() { return summary; }
    String getArchitecture() { return architecture; }
    String getEnvironment() { return environment; }
    Coordinates getCoordinates() { return coordinates; }
    VisitInfo getVisit() { return visit; }
    TeamVisit getTeamVisit() { return teamVisit; }
    List<HistoryEntry> getHistory() { return history; }
    List<String> getCulture() { return culture; }
    List<Image> getImages() { return images; }
    List<Source> getSources() { return sources; }
}
