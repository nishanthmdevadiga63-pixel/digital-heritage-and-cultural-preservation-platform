package com.heritage.api.catalogue;

import java.util.List;
import java.util.Optional;

import com.heritage.api.catalogue.CatalogueDtos.Category;
import com.heritage.api.catalogue.CatalogueDtos.District;
import com.heritage.api.catalogue.CatalogueDtos.Division;
import com.heritage.api.catalogue.CatalogueDtos.Dynasty;
import com.heritage.api.catalogue.CatalogueDtos.Era;
import com.heritage.api.catalogue.CatalogueDtos.Stats;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Lookup tables with live place counts. */
@Repository
public class CatalogueRepository {

    private static final String DISTRICTS = """
            select d.id, d.name, d.name_kn, d.headquarters, d.note,
                   v.id as division_id, v.name as division_name, v.name_kn as division_kn,
                   count(p.id) as place_count, avg(p.latitude) as lat, avg(p.longitude) as lon
              from district d
              join division v on v.id = d.division_id
              left join place p on p.district_id = d.id
            """;
    private static final String DYNASTIES = """
            select y.*, count(pd.place_id) as place_count
              from dynasty y left join place_dynasty pd on pd.dynasty_id = y.id
            """;

    private final JdbcClient jdbc;

    CatalogueRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public List<District> districts() {
        return jdbc.sql(DISTRICTS + " group by d.id, v.id order by d.name").query(CatalogueRepository::district).list();
    }

    public Optional<District> district(String id) {
        return jdbc.sql(DISTRICTS + " where d.id = ? group by d.id, v.id").param(id)
                .query(CatalogueRepository::district).optional();
    }

    public List<Category> categories() {
        return jdbc.sql("""
                select c.id, c.name, c.plural, count(p.id) as place_count
                  from place_category c left join place p on p.category_id = c.id
                 group by c.id order by c.sort_order
                """).query((rs, n) -> new Category(rs.getString("id"), rs.getString("name"), rs.getString("plural"),
                        rs.getInt("place_count"))).list();
    }

    public List<Era> eras() {
        return jdbc.sql("""
                select e.*, count(p.id) as place_count
                  from era e left join place p on p.era_id = e.id
                 group by e.id order by e.sort_order
                """).query((rs, n) -> new Era(rs.getString("id"), rs.getString("name"),
                        (Integer) rs.getObject("start_year"), (Integer) rs.getObject("end_year"),
                        rs.getString("description"), rs.getInt("place_count"))).list();
    }

    public List<Dynasty> dynasties() {
        return jdbc.sql(DYNASTIES + " group by y.id order by y.start_year nulls last, y.name")
                .query(CatalogueRepository::dynasty).list();
    }

    public Optional<Dynasty> dynasty(String id) {
        return jdbc.sql(DYNASTIES + " where y.id = ? group by y.id").param(id)
                .query(CatalogueRepository::dynasty).optional();
    }

    public boolean exists(String table, String id) {
        if (!List.of("district", "place_category", "era", "dynasty").contains(table)) {
            throw new IllegalArgumentException(table);
        }
        return jdbc.sql("select exists(select 1 from " + table + " where id = ?)").param(id)
                .query(Boolean.class).single();
    }

    public Stats stats() {
        return jdbc.sql("""
                select (select count(*) from place) as places,
                       (select count(*) from district) as districts,
                       (select count(distinct district_id) from place) as covered,
                       (select count(distinct dynasty_id) from place_dynasty) as dynasties,
                       (select count(*) from place where unesco) as unesco,
                       (select count(*) from place where visit_date is not null) as visits,
                       (select count(*) from place_image) as photos,
                       (select count(*) from place_source) as sources
                """).query((rs, n) -> new Stats(rs.getInt("places"), rs.getInt("districts"), rs.getInt("covered"),
                        rs.getInt("dynasties"), rs.getInt("unesco"), rs.getInt("visits"), rs.getInt("photos"),
                        rs.getInt("sources"))).single();
    }

    private static District district(java.sql.ResultSet rs, int n) throws java.sql.SQLException {
        return new District(rs.getString("id"), rs.getString("name"), rs.getString("name_kn"),
                new Division(rs.getString("division_id"), rs.getString("division_name"), rs.getString("division_kn")),
                rs.getString("headquarters"), rs.getString("note"), rs.getInt("place_count"),
                (Double) rs.getObject("lat"), (Double) rs.getObject("lon"));
    }

    private static Dynasty dynasty(java.sql.ResultSet rs, int n) throws java.sql.SQLException {
        return new Dynasty(rs.getString("id"), rs.getString("name"), rs.getString("name_kn"),
                (Integer) rs.getObject("start_year"), (Integer) rs.getObject("end_year"), rs.getString("period_label"),
                rs.getString("capital"), rs.getString("summary"), rs.getString("source_url"), rs.getString("era_id"),
                rs.getInt("place_count"));
    }
}
