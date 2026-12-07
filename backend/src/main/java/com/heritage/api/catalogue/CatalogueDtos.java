package com.heritage.api.catalogue;

import java.util.List;

/** Read-only shapes for the browsing pages. Counts are numbers of places. */
public final class CatalogueDtos {

    private CatalogueDtos() {
    }

    /** A short reference to a lookup row. */
    public record Ref(String id, String name) {
    }

    public record Division(String id, String name, String nameKn) {
    }

    public record District(String id, String name, String nameKn, Division division, String headquarters,
            String note, int placeCount, Double centreLat, Double centreLon) {
    }

    public record Category(String id, String name, String plural, int placeCount) {
    }

    public record Era(String id, String name, Integer startYear, Integer endYear, String description, int placeCount) {
    }

    public record Dynasty(String id, String name, String nameKn, Integer startYear, Integer endYear,
            String periodLabel, String capital, String summary, String sourceUrl, String eraId, int placeCount) {
    }

    public record Stats(int places, int districts, int districtsWithPlaces, int dynasties, int unescoPlaces,
            int teamVisits, int photographs, int sources) {
    }

    /** Everything the filters need, in one answer. */
    public record Lookups(List<District> districts, List<Category> categories, List<Era> eras,
            List<Dynasty> dynasties, Stats stats) {
    }
}
