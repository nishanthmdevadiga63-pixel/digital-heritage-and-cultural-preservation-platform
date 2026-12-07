package com.heritage.api.account;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

import com.heritage.api.account.AccountDtos.Count;
import com.heritage.api.account.AccountDtos.Insights;
import com.heritage.api.account.AccountDtos.Member;
import com.heritage.api.account.AccountDtos.MemberCounts;
import com.heritage.api.account.AccountDtos.VisitCounts;
import com.heritage.api.account.AccountDtos.Ref;
import com.heritage.api.account.AccountDtos.TeamPhoto;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Members and their sign-in sessions. */
@Repository
class AccountRepository {

    private static final String MEMBER = """
            select u.id, u.phone, u.role, u.full_name, u.native_town, u.created_at, u.last_login_at,
                   d.id as district_id, d.name as district_name, d.name_kn as district_kn,
                   p.id as place_id, p.name as place_name, p.name_kn as place_kn
              from app_user u
              left join district d on d.id = u.native_district_id
              left join place p on p.id = u.native_place_id
            """;

    private final JdbcClient jdbc;

    AccountRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /** Finds the member with this number, creating an ordinary member on first sign-in. */
    long findOrCreate(String phone) {
        return jdbc.sql("""
                insert into app_user (phone) values (?)
                on conflict (phone) do update set last_login_at = now()
                returning id
                """).param(phone).query(Long.class).single();
    }

    boolean isAdminPhone(String phone) {
        return jdbc.sql("select count(*) from app_user where phone = ? and role = 'ADMIN'").param(phone)
                .query(Integer.class).single() > 0;
    }

    void touchLogin(long id) {
        jdbc.sql("update app_user set last_login_at = now() where id = ?").param(id).update();
    }

    Optional<Member> member(long id) {
        return jdbc.sql(MEMBER + " where u.id = ?").param(id).query(AccountRepository::member).optional();
    }

    boolean districtExists(String id) {
        return jdbc.sql("select count(*) from district where id = ?").param(id).query(Integer.class).single() > 0;
    }

    boolean placeExists(String id) {
        return jdbc.sql("select count(*) from place where id = ?").param(id).query(Integer.class).single() > 0;
    }

    void saveProfile(long id, String fullName, String districtId, String town, String placeId) {
        jdbc.sql("""
                update app_user set full_name = ?, native_district_id = ?, native_town = ?, native_place_id = ?
                 where id = ?
                """).params(fullName, districtId, town, placeId, id).update();
    }

    void createSession(String tokenHash, long userId, OffsetDateTime expiresAt) {
        jdbc.sql("delete from user_session where expires_at < now()").update();
        jdbc.sql("insert into user_session (token_hash, user_id, expires_at) values (?, ?, ?)")
                .params(tokenHash, userId, expiresAt).update();
    }

    /** The member and role a live session belongs to. */
    Optional<SignedIn> session(String tokenHash) {
        return jdbc.sql("""
                select u.id, u.phone, u.role from user_session s join app_user u on u.id = s.user_id
                 where s.token_hash = ? and s.expires_at > now()
                """).param(tokenHash)
                .query((rs, n) -> new SignedIn(rs.getLong("id"), rs.getString("phone"), rs.getString("role")))
                .optional();
    }

    void deleteSession(String tokenHash) {
        jdbc.sql("delete from user_session where token_hash = ?").param(tokenHash).update();
    }

    List<TeamPhoto> teamPhotos() {
        return jdbc.sql("""
                select id, name, visit_date, visit_time, visit_latitude, visit_longitude, visit_photo
                  from place where visit_photo is not null order by visit_date, visit_time
                """).query((rs, n) -> new TeamPhoto(rs.getString("id"), rs.getString("name"),
                        rs.getString("visit_date"), trimSeconds(rs.getString("visit_time")),
                        rs.getDouble("visit_latitude"), rs.getDouble("visit_longitude"), rs.getString("visit_photo")))
                .list();
    }

    boolean isTeamPhoto(String file) {
        return jdbc.sql("select count(*) from place where visit_photo = ?").param(file).query(Integer.class).single() > 0;
    }

    // Days are counted in Indian time.
    private static final String TODAY = "(now() at time zone 'Asia/Kolkata')::date";

    void countVisit() {
        jdbc.sql("insert into site_visit_day (day, visits) values (" + TODAY + ", 1) "
                + "on conflict (day) do update set visits = site_visit_day.visits + 1").update();
    }

    /** False when no such place exists. */
    boolean countPlaceView(String placeId) {
        return jdbc.sql("""
                insert into place_view (place_id, views, last_viewed_at)
                select id, 1, now() from place where id = ?
                on conflict (place_id) do update set views = place_view.views + 1, last_viewed_at = now()
                """).param(placeId).update() > 0;
    }

    Insights insights() {
        MemberCounts members = jdbc.sql("""
                select count(*) as total,
                       count(*) filter (where full_name is not null and native_district_id is not null) as complete,
                       count(*) filter (where created_at > now() - interval '7 days') as joined7,
                       count(*) filter (where (last_login_at at time zone 'Asia/Kolkata')::date = %s) as today,
                       count(*) filter (where last_login_at > now() - interval '7 days') as active7
                  from app_user where role = 'USER'
                """.formatted(TODAY)).query((rs, n) -> new MemberCounts(rs.getInt("total"), rs.getInt("complete"),
                        rs.getInt("joined7"), rs.getInt("today"), rs.getInt("active7"))).single();
        VisitCounts visits = jdbc.sql("""
                select coalesce(sum(visits), 0) as total,
                       coalesce(sum(visits) filter (where day = %1$s), 0) as today,
                       coalesce(sum(visits) filter (where day > %1$s - 7), 0) as last7,
                       coalesce(sum(visits) filter (where day > %1$s - 30), 0) as last30,
                       (select coalesce(sum(views), 0) from place_view) as place_views
                  from site_visit_day
                """.formatted(TODAY)).query((rs, n) -> new VisitCounts(rs.getLong("total"), rs.getInt("today"),
                        rs.getInt("last7"), rs.getInt("last30"), rs.getLong("place_views"))).single();
        List<Count> byDistrict = jdbc.sql("""
                select d.id, d.name, count(*) as n from app_user u join district d on d.id = u.native_district_id
                 where u.role = 'USER' group by d.id order by n desc, d.name limit 8
                """).query((rs, n) -> new Count(rs.getString("id"), rs.getString("name"), rs.getLong("n"))).list();
        List<Count> viewed = jdbc.sql("""
                select p.id, p.name, v.views from place_view v join place p on p.id = v.place_id
                 order by v.views desc, p.name limit 8
                """).query((rs, n) -> new Count(rs.getString("id"), rs.getString("name"), rs.getLong("views"))).list();
        return new Insights(members, visits, byDistrict, viewed);
    }

    private static String trimSeconds(String time) {
        return time == null || time.length() < 5 ? time : time.substring(0, 5);
    }

    private static Member member(ResultSet rs, int row) throws SQLException {
        String districtId = rs.getString("district_id");
        String placeId = rs.getString("place_id");
        String fullName = rs.getString("full_name");
        return new Member(rs.getLong("id"), rs.getString("phone"), rs.getString("role"), fullName,
                districtId == null ? null : new Ref(districtId, rs.getString("district_name"), rs.getString("district_kn")),
                rs.getString("native_town"),
                placeId == null ? null : new Ref(placeId, rs.getString("place_name"), rs.getString("place_kn")),
                fullName != null && districtId != null,
                rs.getObject("created_at", OffsetDateTime.class), rs.getObject("last_login_at", OffsetDateTime.class));
    }
}
