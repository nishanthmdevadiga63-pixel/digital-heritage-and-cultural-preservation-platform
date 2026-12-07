package com.heritage.api.place;

import java.time.LocalDate;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.heritage.api.catalogue.CatalogueDtos.Ref;
import com.heritage.api.place.PlaceParts.Coordinates;
import com.heritage.api.place.PlaceParts.HistoryEntry;
import com.heritage.api.place.PlaceParts.Image;
import com.heritage.api.place.PlaceParts.Source;
import com.heritage.api.place.PlaceParts.TeamVisit;
import com.heritage.api.place.PlaceParts.VisitInfo;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class PlaceDtos {

    private PlaceDtos() {
    }

    /** A whole place as an editor sends it. Every place needs at least one photo and one source. */
    public record PlaceRequest(
            @NotNull @Pattern(regexp = "[a-z0-9]+(-[a-z0-9]+)*", message = "use lower-case words joined by hyphens")
            @Size(max = 60) String id,
            @NotBlank @Size(max = 150) String name,
            @Size(max = 150) String nameKn,
            @NotBlank @Size(max = 40) String categoryId,
            @NotBlank @Size(max = 40) String districtId,
            @Size(max = 500) String districtConflict,
            @Size(max = 40) String eraId,
            @Size(max = 80) String periodLabel,
            @Min(-3000) @Max(2100) Integer builtFrom,
            @Min(-3000) @Max(2100) Integer builtTo,
            Protection protection,
            @Size(max = 120) String town,
            @Size(max = 600) @Pattern(regexp = "https://\\S+") String wikipediaUrl,
            @Size(max = 20) @Pattern(regexp = "Q[0-9]+") String wikidataId,
            Boolean featured,
            @Size(max = 8) List<@NotBlank @Size(max = 40) String> dynasties,
            @NotBlank @Size(max = 900) String summary,
            @Size(max = 6000) String architecture,
            @Size(max = 2000) String environment,
            @NotNull @Valid Coordinates coordinates,
            @NotNull @Valid VisitInfo visit,
            @Valid TeamVisit teamVisit,
            @NotNull @Size(max = 60) List<@NotNull @Valid HistoryEntry> history,
            @NotNull @Size(max = 40) List<@NotBlank @Size(max = 2000) String> culture,
            @NotEmpty @Size(max = 40) List<@NotNull @Valid Image> images,
            @NotEmpty @Size(max = 40) List<@NotNull @Valid Source> sources) {
    }

    /** One place in full. Display names of lookups are included so clients need no second request. */
    public record PlaceResponse(String id, String name, String nameKn, String type, String categoryId,
            String district, String districtId, String districtKn, String division, String districtConflict,
            String era, String eraId, String periodLabel, Integer builtFrom, Integer builtTo, List<Ref> dynasties,
            Protection protection, boolean unesco, String town, String wikipediaUrl, String wikidataId, boolean featured,
            String summary, String architecture, String environment, Coordinates coordinates, VisitInfo visit,
            TeamVisit teamVisit, Condition condition, List<HistoryEntry> history, List<String> culture,
            List<Image> images, List<Source> sources) {
    }

    /** A place as shown in lists, cards and map pins. distanceKm is present only in distance searches. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record PlaceSummary(String id, String name, String nameKn, String summary, String type, String categoryId,
            String district, String districtId, String districtKn, String districtConflict, String era, String eraId,
            String periodLabel, Integer builtFrom, List<Ref> dynasties, boolean unesco, Protection protection,
            Coordinates coordinates, Image image, boolean teamVisited, boolean featured, Double distanceKm) {
    }

    /** One page of results. page starts at 1. */
    public record Page<T>(List<T> items, int page, int size, long total, int totalPages) {
    }

    /** Newest observations come first. */
    public record Condition(String status, List<ObservationResponse> observations) {

        static Condition of(List<Observation> observations) {
            return new Condition(observations.isEmpty() ? "not_recorded" : "recorded",
                    observations.stream().map(ObservationResponse::of).toList());
        }
    }

    public record ObservationRequest(
            @NotNull ConditionItem item,
            @NotBlank @Size(max = 1000) String note,
            @Min(1) @Max(5) Integer rating,
            @NotNull @PastOrPresent LocalDate observedOn,
            @NotBlank @Size(max = 120) String observer) {
    }

    public record ObservationResponse(Long id, ConditionItem item, String note, Integer rating, LocalDate observedOn,
            String observer) {

        static ObservationResponse of(Observation o) {
            return new ObservationResponse(o.getId(), o.getItem(), o.getNote(), o.getRating(), o.getObservedOn(),
                    o.getObserver());
        }
    }
}
