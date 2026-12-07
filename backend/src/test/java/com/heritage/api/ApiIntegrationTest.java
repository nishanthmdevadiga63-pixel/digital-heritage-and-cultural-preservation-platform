package com.heritage.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

/** Runs the whole API against a real, throwaway PostgreSQL. Needs Docker. */
@Testcontainers
@AutoConfigureMockMvc
@SpringBootTest(properties = {
        "spring.config.import=",
        "app.admin.username=tester",
        "app.admin.password=test-only-password-123",
        "app.survey.responses-per-hour=5",
        "app.auth.fixed-code=1234",
        "app.auth.admin-code=4321"
})
class ApiIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17-alpine");

    @Autowired
    MockMvc mvc;

    @Autowired
    JdbcTemplate jdbc;

    private static RequestPostProcessor admin() {
        return httpBasic("tester", "test-only-password-123");
    }

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder request, String body) {
        return request.contentType(MediaType.APPLICATION_JSON).content(body);
    }

    private static long idIn(String body) {
        Matcher matcher = Pattern.compile("\"id\":(\\d+)").matcher(body);
        assertThat(matcher.find()).isTrue();
        return Long.parseLong(matcher.group(1));
    }

    @Test
    void placesArePagedFilteredAndSearchable() throws Exception {
        mvc.perform(get("/api/places").param("size", "5")).andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(5))
                .andExpect(jsonPath("$.page").value(1))
                .andExpect(jsonPath("$.total").value(org.hamcrest.Matchers.greaterThan(100)))
                .andExpect(jsonPath("$.items[0].district").exists())
                .andExpect(jsonPath("$.items[0].image.source").exists())
                .andExpect(jsonPath("$.items[0].coordinates.lat").isNumber());
        mvc.perform(get("/api/places").param("q", "Gol Gumbaz"))
                .andExpect(jsonPath("$.items[0].id").value("gol-gumbaz"));
        mvc.perform(get("/api/places").param("q", "ಮೈಸೂರು ಅರಮನೆ"))
                .andExpect(jsonPath("$.items[0].id").value("mysore-palace"));
        mvc.perform(get("/api/places").param("district", "mysuru").param("category", "palace"))
                .andExpect(jsonPath("$.items[*].districtId").value(org.hamcrest.Matchers.everyItem(org.hamcrest.Matchers.is("mysuru"))))
                .andExpect(jsonPath("$.items[*].type").value(org.hamcrest.Matchers.everyItem(org.hamcrest.Matchers.is("Palace"))));
        mvc.perform(get("/api/places").param("dynasty", "hoysala").param("size", "60"))
                .andExpect(jsonPath("$.items[*].dynasties[*].id").value(org.hamcrest.Matchers.hasItem("hoysala")));
        mvc.perform(get("/api/places").param("unesco", "true"))
                .andExpect(jsonPath("$.items[*].unesco").value(org.hamcrest.Matchers.everyItem(org.hamcrest.Matchers.is(true))));
        mvc.perform(get("/api/places").param("size", "500")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/places").param("sort", "nonsense")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/places").param("q", "zzqx-no-such-place")).andExpect(jsonPath("$.total").value(0));

        mvc.perform(get("/api/places/mysore-palace")).andExpect(status().isOk())
                .andExpect(jsonPath("$.history[0].when").exists())
                .andExpect(jsonPath("$.district").value("Mysuru"))
                .andExpect(jsonPath("$.division").value("Mysuru"))
                .andExpect(jsonPath("$.dynasties[0].id").value("mysore"))
                .andExpect(jsonPath("$.teamVisit").isEmpty());
        mvc.perform(get("/api/places/srirangapatna-fort")).andExpect(jsonPath("$.teamVisit.time").value("16:20"))
                .andExpect(jsonPath("$.teamVisit.photo").doesNotExist());
        mvc.perform(get("/api/places/nowhere")).andExpect(status().isNotFound());
        mvc.perform(get("/api/health")).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void nearbyPlacesComeNearestFirst() throws Exception {
        mvc.perform(get("/api/places/mysore-palace/nearby").param("radiusKm", "30"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].distanceKm").isNumber())
                .andExpect(jsonPath("$[*].id").value(org.hamcrest.Matchers.not(org.hamcrest.Matchers.hasItem("mysore-palace"))))
                .andExpect(jsonPath("$[*].distanceKm").value(org.hamcrest.Matchers.everyItem(org.hamcrest.Matchers.lessThanOrEqualTo(30.0))));
        mvc.perform(get("/api/places/near").param("lat", "15.335").param("lon", "76.46").param("radiusKm", "5"))
                .andExpect(jsonPath("$[0].districtId").value("vijayanagara"));
        mvc.perform(get("/api/places/near").param("lat", "15").param("lon", "76").param("radiusKm", "9000"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void lookupsCarryPlaceCounts() throws Exception {
        mvc.perform(get("/api/districts")).andExpect(jsonPath("$.length()").value(31))
                .andExpect(jsonPath("$[*].placeCount").value(org.hamcrest.Matchers.everyItem(org.hamcrest.Matchers.greaterThanOrEqualTo(0))));
        mvc.perform(get("/api/districts/hassan")).andExpect(jsonPath("$.division.id").value("mysuru"));
        mvc.perform(get("/api/dynasties/hoysala")).andExpect(jsonPath("$.placeCount").value(org.hamcrest.Matchers.greaterThan(5)));
        mvc.perform(get("/api/dynasties/nobody")).andExpect(status().isNotFound());
        mvc.perform(get("/api/lookups")).andExpect(jsonPath("$.stats.districtsWithPlaces").value(org.hamcrest.Matchers.greaterThan(25)))
                .andExpect(jsonPath("$.stats.places").value(org.hamcrest.Matchers.greaterThan(100)))
                .andExpect(jsonPath("$.eras.length()").value(8))
                .andExpect(jsonPath("$.categories[0].id").value("temple"));
    }

    @Test
    void everyTableHasRowLevelSecurity() {
        Integer unprotected = jdbc.queryForObject("""
                select count(*) from pg_tables
                where schemaname = 'heritage' and tablename <> 'flyway_schema_history' and not rowsecurity
                """, Integer.class);
        assertThat(unprotected).isZero();
    }

    @Test
    void adminAreaNeedsTheRightLogin() throws Exception {
        mvc.perform(get("/api/admin/me")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/me").with(httpBasic("tester", "wrong-password"))).andExpect(status().isUnauthorized());
        mvc.perform(delete("/api/admin/places/mysore-palace")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/me").with(admin())).andExpect(status().isOk());
        mvc.perform(get("/somewhere-else")).andExpect(status().isUnauthorized());
    }

    @Test
    void onlyTheWebsiteOriginMayCallFromABrowser() throws Exception {
        mvc.perform(options("/api/places").header("Origin", "http://localhost:5173")
                .header("Access-Control-Request-Method", "GET"))
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
        mvc.perform(options("/api/places").header("Origin", "https://unknown.example")
                .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isForbidden());
    }

    @Test
    void placesCanBeCreatedChangedAndDeleted() throws Exception {
        String place = """
                {"id":"test-place","name":"Test Place","nameKn":"ಪರೀಕ್ಷೆ","categoryId":"fort","districtId":"hassan",
                 "dynasties":["hoysala"],"protection":"ASI_NATIONAL","builtFrom":1100,"summary":"A place used by tests.","architecture":"None.",
                 "coordinates":{"lat":13.0,"lon":76.1},"visit":{"verified":false,"note":"Test only."},
                 "history":[{"when":"1900","text":"First."},{"when":"1901","text":"Second."}],"culture":["One."],
                 "images":[{"file":"test.jpg","author":"Tester","licence":"CC0","source":"https://example.org/p"}],
                 "sources":[{"title":"Test","url":"https://example.org","accessed":"2026-01-01"}]}
                """;
        mvc.perform(json(post("/api/admin/places"), place).with(admin())).andExpect(status().isCreated());
        mvc.perform(json(post("/api/admin/places"), place).with(admin())).andExpect(status().isConflict());

        String changed = place.replace("[{\"when\":\"1900\",\"text\":\"First.\"},", "[").replace("Test Place", "Renamed");
        mvc.perform(json(put("/api/admin/places/test-place"), changed).with(admin())).andExpect(status().isOk());
        mvc.perform(get("/api/places/test-place"))
                .andExpect(jsonPath("$.name").value("Renamed"))
                .andExpect(jsonPath("$.history.length()").value(1))
                .andExpect(jsonPath("$.history[0].when").value("1901"))
                .andExpect(jsonPath("$.district").value("Hassan"))
                .andExpect(jsonPath("$.dynasties[0].name").value("Hoysala Empire"));
        mvc.perform(json(put("/api/admin/places/test-place"), changed.replace("\"hassan\"", "\"atlantis\"")).with(admin()))
                .andExpect(status().isBadRequest());

        String unsafe = place.replace("test-place", "bad-place").replace("https://example.org/p", "javascript:alert(1)");
        mvc.perform(json(post("/api/admin/places"), unsafe).with(admin())).andExpect(status().isBadRequest());

        mvc.perform(delete("/api/admin/places/test-place").with(admin())).andExpect(status().isNoContent());
        mvc.perform(get("/api/places/test-place")).andExpect(status().isNotFound());
    }

    @Test
    void observationsAppearOnThePlaceNewestFirst() throws Exception {
        String url = "/api/admin/places/chamundi-betta/observations";
        String older = """
                {"item":"Cleanliness","note":"Older test note.","rating":2,"observedOn":"2026-01-01","observer":"Tester"}
                """;
        long first = idIn(mvc.perform(json(post(url), older).with(admin())).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString());
        long second = idIn(mvc.perform(json(post(url), older.replace("Older", "Newer").replace("01-01", "02-01")).with(admin()))
                .andReturn().getResponse().getContentAsString());
        mvc.perform(get("/api/places/chamundi-betta"))
                .andExpect(jsonPath("$.condition.status").value("recorded"))
                .andExpect(jsonPath("$.condition.observations[0].note").value("Newer test note."))
                .andExpect(jsonPath("$.condition.observations[0].item").value("Cleanliness"));
        mvc.perform(json(post(url), older.replace("\"rating\":2", "\"rating\":9")).with(admin()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.rating").exists());
        for (long id : new long[] { first, second }) {
            mvc.perform(delete("/api/admin/observations/" + id).with(admin())).andExpect(status().isNoContent());
        }
    }

    @Test
    void surveyCollectsAnswersAndReportsPercentages() throws Exception {
        String questions = "/api/admin/places/mysore-palace/survey/questions";
        long choice = idIn(mvc.perform(json(post(questions),
                "{\"prompt\":\"Test choice?\",\"type\":\"CHOICE\",\"options\":[\"Yes\",\"No\"]}").with(admin()))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
        long text = idIn(mvc.perform(json(post(questions), "{\"prompt\":\"Test comment?\",\"type\":\"TEXT\"}").with(admin()))
                .andReturn().getResponse().getContentAsString());
        mvc.perform(json(post(questions), "{\"prompt\":\"Bad\",\"type\":\"CHOICE\",\"options\":[\"Only\"]}").with(admin()))
                .andExpect(status().isBadRequest());

        String submit = "/api/places/mysore-palace/survey/responses";
        String yes = "{\"respondentType\":\"VISITOR\",\"answers\":[{\"questionId\":%d,\"value\":\"Yes\"},{\"questionId\":%d,\"value\":\"=1+1\"}]}"
                .formatted(choice, text);
        mvc.perform(json(post(submit), yes)).andExpect(status().isCreated());
        mvc.perform(json(post(submit), yes)).andExpect(status().isCreated());
        mvc.perform(json(post(submit), yes.replace("\"Yes\"", "\"No\""))).andExpect(status().isCreated());
        mvc.perform(json(post(submit), yes.replace("\"Yes\"", "\"Maybe\""))).andExpect(status().isBadRequest());

        mvc.perform(get("/api/places/mysore-palace/survey/results"))
                .andExpect(jsonPath("$.responses").value(3))
                .andExpect(jsonPath("$.questions[0].shares[0].percentage").value(66.7))
                .andExpect(jsonPath("$.questions[1].answered").value(3))
                .andExpect(jsonPath("$.questions[1].shares.length()").value(0));

        String csv = mvc.perform(get("/api/admin/survey/export.csv").with(admin())).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertThat(csv).contains("\"'=1+1\"").contains("Test choice?");
        mvc.perform(get("/api/admin/survey/export.csv")).andExpect(status().isUnauthorized());

        // The fifth submission is allowed, the sixth is over the limit set for this test.
        mvc.perform(json(post(submit), yes)).andExpect(status().isCreated());
        mvc.perform(json(post(submit), yes)).andExpect(status().isTooManyRequests());

        mvc.perform(delete("/api/admin/survey/questions/" + choice).with(admin())).andExpect(status().isConflict());
        mvc.perform(delete("/api/admin/survey/questions/" + choice).param("deleteAnswers", "true").with(admin()))
                .andExpect(status().isNoContent());
        mvc.perform(delete("/api/admin/survey/questions/" + text).param("deleteAnswers", "true").with(admin()))
                .andExpect(status().isNoContent());
    }

    private String signIn(String phone) throws Exception {
        boolean admin = phone.equals("9999999999");
        mvc.perform(json(post("/api/auth/code"), "{\"phone\":\"" + phone + "\"}")).andExpect(status().isOk())
                .andExpect(jsonPath("$.testMode").value(!admin));
        String code = admin ? "4321" : "1234";
        String body = mvc.perform(json(post("/api/auth/verify"), "{\"phone\":\"" + phone + "\",\"code\":\"" + code + "\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        Matcher matcher = Pattern.compile("\"token\":\"([^\"]+)\"").matcher(body);
        assertThat(matcher.find()).isTrue();
        return matcher.group(1);
    }

    @Test
    void membersSignInWithACodeAndMakeAProfile() throws Exception {
        mvc.perform(json(post("/api/auth/code"), "{\"phone\":\"12345\"}")).andExpect(status().isBadRequest());
        mvc.perform(json(post("/api/auth/verify"), "{\"phone\":\"9876543210\",\"code\":\"0000\"}"))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/me")).andExpect(status().isUnauthorized())
                .andExpect(header().doesNotExist("WWW-Authenticate"));

        String token = signIn("9876543210");
        mvc.perform(get("/api/me").header("Authorization", "Bearer " + token)).andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("USER"))
                .andExpect(jsonPath("$.profileComplete").value(false));
        mvc.perform(json(put("/api/me/profile"), "{\"fullName\":\"Test Member\",\"nativeDistrictId\":\"nowhere\"}")
                .header("Authorization", "Bearer " + token)).andExpect(status().isBadRequest());
        mvc.perform(json(put("/api/me/profile"),
                        "{\"fullName\":\"Test Member\",\"nativeDistrictId\":\"mandya\",\"nativeTown\":\"Melukote\",\"nativePlaceId\":\"srirangapatna-fort\"}")
                .header("Authorization", "Bearer " + token)).andExpect(status().isOk())
                .andExpect(jsonPath("$.profileComplete").value(true))
                .andExpect(jsonPath("$.nativeDistrict.name").value("Mandya"))
                .andExpect(jsonPath("$.nativePlace.id").value("srirangapatna-fort"));

        // Ordinary members cannot reach the administrator's pages or the team photographs.
        mvc.perform(get("/api/admin/team-photos").header("Authorization", "Bearer " + token)).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/insights").header("Authorization", "Bearer " + token)).andExpect(status().isForbidden());
        mvc.perform(json(post("/api/auth/verify"), "{\"phone\":\"9876543210\",\"code\":\"12345\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(json(post("/api/auth/code"), "{\"phone\":\"98765432101\"}")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/admin/team-photos/team-chamundi.jpg")).andExpect(status().isUnauthorized());

        mvc.perform(post("/api/auth/sign-out").header("Authorization", "Bearer " + token)).andExpect(status().isNoContent());
        mvc.perform(get("/api/me").header("Authorization", "Bearer " + token)).andExpect(status().isUnauthorized());
    }

    @Test
    void theAdministratorSeesTeamPhotosAndMembers() throws Exception {
        // The shared test code does not open the administrator's number once a private admin code is set.
        mvc.perform(json(post("/api/auth/verify"), "{\"phone\":\"9999999999\",\"code\":\"1234\"}"))
                .andExpect(status().isUnauthorized());
        String token = signIn("9999999999");
        mvc.perform(get("/api/admin/team").header("Authorization", "Bearer " + token)).andExpect(status().isOk())
                .andExpect(jsonPath("$.members.length()").value(4));
        mvc.perform(get("/api/me").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.role").value("ADMIN"));
        mvc.perform(get("/api/admin/team-photos").header("Authorization", "Bearer " + token)).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3));
        mvc.perform(get("/api/admin/team-photos/team-chamundi.jpg").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andExpect(header().string("Content-Type", "image/jpeg"));
        mvc.perform(get("/api/admin/team-photos/mysore-palace-1.jpg").header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound());
        mvc.perform(post("/api/track/visit")).andExpect(status().isNoContent());
        mvc.perform(post("/api/track/places/hampi")).andExpect(status().isNoContent());
        mvc.perform(post("/api/track/places/nowhere")).andExpect(status().isNotFound());
        mvc.perform(get("/api/admin/insights").header("Authorization", "Bearer " + token)).andExpect(status().isOk())
                .andExpect(jsonPath("$.visits.today").value(org.hamcrest.Matchers.greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.mostViewedPlaces[0].id").value("hampi"))
                // Thirty days, oldest first, with quiet days given as zero.
                .andExpect(jsonPath("$.visitsByDay.length()").value(30))
                .andExpect(jsonPath("$.visitsByDay[29].count").value(org.hamcrest.Matchers.greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.joinsByDay.length()").value(30))
                .andExpect(jsonPath("$.viewsByDistrict").isArray())
                .andExpect(jsonPath("$.surveys.total").isNumber())
                // Counts only: no member's name or number is ever listed.
                .andExpect(jsonPath("$..phone").isEmpty());
    }
}
