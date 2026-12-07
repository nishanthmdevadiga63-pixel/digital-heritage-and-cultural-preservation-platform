package com.heritage.api.place;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

import com.heritage.api.catalogue.CatalogueDtos.Ref;
import com.heritage.api.common.Errors;
import com.heritage.api.place.PlaceDtos.Page;
import com.heritage.api.place.PlaceDtos.PlaceSummary;
import com.heritage.api.place.PlaceParts.Coordinates;
import com.heritage.api.place.PlaceParts.Image;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/** Read-side queries for listing, filtering and distance search. */
@Component
class PlaceSearch {

    static final int MAX_PAGE_SIZE = 60;
    private static final double EARTH_KM = 6371.0;

    private static final String SELECT = """
            select p.id, p.name, p.name_kn, p.summary, p.latitude, p.longitude, p.unesco, p.protection,
                   p.built_from, p.period_label, p.district_conflict, p.featured, (p.visit_date is not null) as visited,
                   c.id as category_id, c.name as category_name,
                   d.id as district_id, d.name as district_name, d.name_kn as district_kn,
                   e.id as era_id, e.name as era_name
            """;
    private static final String FROM = """
              from place p
              join district d on d.id = p.district_id
              join place_category c on c.id = p.category_id
              left join era e on e.id = p.era_id
            """;
    private static final Map<String, String> ORDER = Map.of(
            "curated", "p.featured desc, p.sort_order, p.name",
            "name", "p.name",
            "oldest", "p.built_from nulls last, p.name",
            "newest", "p.built_from desc nulls last, p.name",
            "district", "d.name, p.name");

    /** Filters a visitor can combine. Blank values are ignored. */
    record Filter(String q, String district, String category, String dynasty, String era, Boolean unesco,
            Boolean visited) {
    }

    private final JdbcClient jdbc;

    PlaceSearch(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    Page<PlaceSummary> search(Filter filter, String sort, int page, int size) {
        if (page < 1) throw Errors.badRequest("page starts at 1");
        if (size < 1 || size > MAX_PAGE_SIZE) throw Errors.badRequest("size must be between 1 and " + MAX_PAGE_SIZE);
        Map<String, Object> params = new HashMap<>();
        StringBuilder where = new StringBuilder(" where true");
        String q = blank(filter.q()) ? null : filter.q().trim();
        if (q != null) {
            if (q.length() > 120) throw Errors.badRequest("search text is too long");
            params.put("q", q);
            params.put("like", "%" + q.toLowerCase(Locale.ROOT).replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%");
            where.append(" " + """
                     and (p.search_vector @@ websearch_to_tsquery('english', :q)
                          or lower(p.name) like :like or p.name_kn like :like or lower(coalesce(p.town, '')) like :like
                          or lower(d.name) like :like or d.name_kn like :like or lower(c.name) like :like)""");
        }
        equal(where, params, "p.district_id", "district", filter.district());
        equal(where, params, "p.category_id", "category", filter.category());
        equal(where, params, "p.era_id", "era", filter.era());
        if (!blank(filter.dynasty())) {
            params.put("dynasty", filter.dynasty());
            where.append(" and exists (select 1 from place_dynasty pd where pd.place_id = p.id and pd.dynasty_id = :dynasty)");
        }
        if (filter.unesco() != null) {
            params.put("unesco", filter.unesco());
            where.append(" and p.unesco = :unesco");
        }
        if (filter.visited() != null) {
            where.append(filter.visited() ? " and p.visit_date is not null" : " and p.visit_date is null");
        }
        String sortKey = blank(sort) ? (q == null ? "curated" : "relevance") : sort;
        String order;
        if (sortKey.equals("relevance")) {
            order = q == null ? ORDER.get("curated")
                    : "ts_rank(p.search_vector, websearch_to_tsquery('english', :q)) desc, (lower(p.name) like :like) desc, p.name";
        } else {
            order = ORDER.get(sortKey);
            if (order == null) throw Errors.badRequest("sort must be one of relevance, curated, name, oldest, newest, district");
        }
        params.put("limit", size);
        params.put("offset", (page - 1) * size);

        List<Row> rows = jdbc.sql(SELECT + ", count(*) over () as total" + FROM + where + " order by " + order
                + " limit :limit offset :offset").params(params).query(PlaceSearch::row).list();
        long total = rows.isEmpty() ? count(where.toString(), params) : rows.getFirst().total();
        return new Page<>(summaries(rows, Map.of()), page, size, total, (int) Math.ceil(total / (double) size));
    }

    /** Every place, lightly described, for the map and offline copies. */
    List<PlaceSummary> all() {
        return summaries(jdbc.sql(SELECT + ", 0 as total" + FROM + " order by p.featured desc, p.sort_order, p.name")
                .query(PlaceSearch::row).list(), Map.of());
    }

    List<PlaceSummary> byIds(List<String> ids) {
        if (ids.isEmpty()) return List.of();
        List<Row> rows = jdbc.sql(SELECT + ", 0 as total" + FROM + " where p.id in (:ids) order by p.name")
                .param("ids", ids).query(PlaceSearch::row).list();
        return summaries(rows, Map.of());
    }

    /** Places within radiusKm of a point, nearest first. */
    List<PlaceSummary> near(double lat, double lon, String excludeId, double radiusKm, int limit) {
        if (radiusKm <= 0 || radiusKm > 500) throw Errors.badRequest("radiusKm must be between 1 and 500");
        if (limit < 1 || limit > 30) throw Errors.badRequest("limit must be between 1 and 30");
        // A box around the point lets the position index discard far places before distances are worked out.
        double dLat = radiusKm / 110.574;
        double dLon = radiusKm / (111.320 * Math.cos(Math.toRadians(lat)));
        String distance = "2 * " + EARTH_KM + " * asin(sqrt(power(sin(radians(p.latitude - :lat) / 2), 2)"
                + " + cos(radians(:lat)) * cos(radians(p.latitude)) * power(sin(radians(p.longitude - :lon) / 2), 2)))";
        List<Row> rows = jdbc.sql("select * from (" + SELECT + ", 0 as total, " + distance + " as km" + FROM
                        + " where p.id <> :exclude and p.latitude between :lat - :dlat and :lat + :dlat"
                        + " and p.longitude between :lon - :dlon and :lon + :dlon) near"
                        + " where km <= :radius order by km limit :limit")
                .param("lat", lat).param("lon", lon).param("exclude", excludeId == null ? "" : excludeId)
                .param("dlat", dLat).param("dlon", dLon).param("radius", radiusKm).param("limit", limit)
                .query((rs, n) -> row(rs, n).withKm(rs.getDouble("km"))).list();
        Map<String, Double> km = rows.stream().collect(Collectors.toMap(Row::id, Row::km, (a, b) -> a, LinkedHashMap::new));
        return summaries(rows, km);
    }

    private long count(String where, Map<String, Object> params) {
        Map<String, Object> countParams = new HashMap<>(params);
        countParams.remove("limit");
        countParams.remove("offset");
        return jdbc.sql("select count(*)" + FROM + where).params(countParams).query(Long.class).single();
    }

    private List<PlaceSummary> summaries(List<Row> rows, Map<String, Double> km) {
        if (rows.isEmpty()) return List.of();
        List<String> ids = rows.stream().map(Row::id).toList();
        Map<String, List<Ref>> dynasties = new HashMap<>();
        jdbc.sql("""
                select pd.place_id, y.id, y.name from place_dynasty pd join dynasty y on y.id = pd.dynasty_id
                 where pd.place_id in (:ids) order by pd.place_id, pd.position
                """).param("ids", ids).query(rs -> {
                    dynasties.computeIfAbsent(rs.getString("place_id"), k -> new ArrayList<>())
                            .add(new Ref(rs.getString("id"), rs.getString("name")));
                });
        Map<String, Image> images = new HashMap<>();
        jdbc.sql("select * from place_image where place_id in (:ids) and position = 0").param("ids", ids)
                .query(rs -> {
                    images.put(rs.getString("place_id"), new Image(rs.getString("file"), rs.getString("author"),
                            rs.getString("licence"), rs.getString("licence_url"), rs.getString("source_url"),
                            (Integer) rs.getObject("width"), (Integer) rs.getObject("height"), rs.getString("caption")));
                });
        return rows.stream().map(r -> new PlaceSummary(r.id(), r.name(), r.nameKn(), r.summary(), r.categoryName(),
                r.categoryId(), r.districtName(), r.districtId(), r.districtKn(), r.districtConflict(), r.eraName(),
                r.eraId(), r.periodLabel(), r.builtFrom(), dynasties.getOrDefault(r.id(), List.of()), r.unesco(),
                Protection.valueOf(r.protection()), new Coordinates(r.lat(), r.lon()), images.get(r.id()), r.visited(),
                r.featured(), km.containsKey(r.id()) ? Math.round(km.get(r.id()) * 10) / 10.0 : null)).toList();
    }

    private static void equal(StringBuilder where, Map<String, Object> params, String column, String key, String value) {
        if (blank(value)) return;
        params.put(key, value.trim());
        where.append(" and ").append(column).append(" = :").append(key);
    }

    private static boolean blank(String value) {
        return value == null || value.isBlank();
    }

    private record Row(String id, String name, String nameKn, String summary, double lat, double lon, boolean unesco,
            String protection, Integer builtFrom, String periodLabel, String districtConflict, boolean featured,
            boolean visited, String categoryId, String categoryName, String districtId, String districtName,
            String districtKn, String eraId, String eraName, long total, Double km) {

        Row withKm(double distance) {
            return new Row(id, name, nameKn, summary, lat, lon, unesco, protection, builtFrom, periodLabel,
                    districtConflict, featured, visited, categoryId, categoryName, districtId, districtName, districtKn,
                    eraId, eraName, total, distance);
        }
    }

    private static Row row(ResultSet rs, int n) throws SQLException {
        return new Row(rs.getString("id"), rs.getString("name"), rs.getString("name_kn"), rs.getString("summary"),
                rs.getDouble("latitude"), rs.getDouble("longitude"), rs.getBoolean("unesco"),
                rs.getString("protection"), (Integer) rs.getObject("built_from"), rs.getString("period_label"),
                rs.getString("district_conflict"), rs.getBoolean("featured"), rs.getBoolean("visited"),
                rs.getString("category_id"), rs.getString("category_name"), rs.getString("district_id"),
                rs.getString("district_name"), rs.getString("district_kn"), rs.getString("era_id"),
                rs.getString("era_name"), rs.getLong("total"), null);
    }
}
