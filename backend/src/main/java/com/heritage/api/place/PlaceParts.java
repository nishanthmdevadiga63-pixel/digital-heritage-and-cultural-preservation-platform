package com.heritage.api.place;

import java.time.LocalDate;
import java.time.LocalTime;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/** The parts a place is made of. Each is both the stored shape and the JSON shape. */
public final class PlaceParts {

    /** Links shown to visitors must be ordinary web addresses. */
    static final String WEB_URL = "https?://\\S+";
    /** A photo is a file name served by the website, or a full https address. */
    static final String PHOTO = "https://\\S+|[A-Za-z0-9][A-Za-z0-9._-]*\\.(jpg|jpeg|png|webp)";

    private PlaceParts() {
    }

    @Embeddable
    public record Coordinates(
            @JsonProperty("lat") @Column(name = "latitude") @NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
            @JsonProperty("lon") @Column(name = "longitude") @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude) {
    }

    @Embeddable
    public record VisitInfo(
            @Column(name = "visit_hours") @Size(max = 300) String hours,
            @Column(name = "visit_verified") boolean verified,
            @Column(name = "visit_note") @NotBlank @Size(max = 1000) String note) {
    }

    @Embeddable
    public record TeamVisit(
            @Column(name = "visit_date") @NotNull LocalDate date,
            @Column(name = "visit_time") @JsonFormat(pattern = "HH:mm") LocalTime time,
            @JsonProperty("lat") @Column(name = "visit_latitude") @NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
            @JsonProperty("lon") @Column(name = "visit_longitude") @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude,
            // Optional in a request: left out, the photograph already on file is kept.
            @JsonInclude(JsonInclude.Include.NON_NULL)
            @Column(name = "visit_photo") @Size(max = 500) @Pattern(regexp = PHOTO) String photo) {
    }

    @Embeddable
    public record HistoryEntry(
            @JsonProperty("when") @Column(name = "period") @NotBlank @Size(max = 80) String period,
            @JsonProperty("text") @Column(name = "description") @NotBlank @Size(max = 2000) String description) {
    }

    @Embeddable
    public record Image(
            @Column(name = "file") @NotBlank @Size(max = 500) @Pattern(regexp = PHOTO) String file,
            @Column(name = "author") @NotBlank @Size(max = 300) String author,
            @Column(name = "licence") @NotBlank @Size(max = 100) String licence,
            @Column(name = "licence_url") @Size(max = 500) @Pattern(regexp = WEB_URL) String licenceUrl,
            @JsonProperty("source") @Column(name = "source_url") @NotBlank @Size(max = 600) @Pattern(regexp = WEB_URL) String sourceUrl,
            @Column(name = "width") @Positive Integer width,
            @Column(name = "height") @Positive Integer height,
            @Column(name = "caption") @Size(max = 300) String caption) {
    }

    @Embeddable
    public record Source(
            @Column(name = "title") @NotBlank @Size(max = 300) String title,
            @Column(name = "url") @NotBlank @Size(max = 600) @Pattern(regexp = WEB_URL) String url,
            @Column(name = "licence") @Size(max = 100) String licence,
            @Column(name = "accessed") @NotNull LocalDate accessed,
            @Column(name = "revision_id") Long revisionId) {
    }
}
