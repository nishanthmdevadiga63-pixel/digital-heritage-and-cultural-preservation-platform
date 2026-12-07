package com.heritage.api.place;

import java.util.List;

import com.heritage.api.catalogue.CatalogueDtos.Ref;
import com.heritage.api.catalogue.CatalogueRepository;
import com.heritage.api.common.Errors;
import com.heritage.api.place.PlaceParts.TeamVisit;
import com.heritage.api.place.PlaceDtos.Condition;
import com.heritage.api.place.PlaceDtos.ObservationRequest;
import com.heritage.api.place.PlaceDtos.ObservationResponse;
import com.heritage.api.place.PlaceDtos.Page;
import com.heritage.api.place.PlaceDtos.PlaceRequest;
import com.heritage.api.place.PlaceDtos.PlaceResponse;
import com.heritage.api.place.PlaceDtos.PlaceSummary;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class PlaceService {

    private final PlaceRepository places;
    private final ObservationRepository observations;
    private final PlaceSearch search;
    private final CatalogueRepository catalogue;
    private final JdbcClient jdbc;

    PlaceService(PlaceRepository places, ObservationRepository observations, PlaceSearch search,
            CatalogueRepository catalogue, JdbcClient jdbc) {
        this.places = places;
        this.observations = observations;
        this.search = search;
        this.catalogue = catalogue;
        this.jdbc = jdbc;
    }

    public Page<PlaceSummary> search(PlaceSearch.Filter filter, String sort, int page, int size) {
        return search.search(filter, sort, page, size);
    }

    public List<PlaceSummary> all() {
        return search.all();
    }

    public List<PlaceSummary> nearPlace(String id, double radiusKm, int limit) {
        Place place = find(id);
        return search.near(place.getCoordinates().latitude(), place.getCoordinates().longitude(), id, radiusKm, limit);
    }

    public List<PlaceSummary> nearPoint(double lat, double lon, double radiusKm, int limit) {
        if (lat < -90 || lat > 90 || lon < -180 || lon > 180) throw Errors.badRequest("lat or lon is out of range");
        return search.near(lat, lon, null, radiusKm, limit);
    }

    public PlaceResponse get(String id) {
        return respond(find(id));
    }

    /** Fails with 404 when there is no such place. */
    public void requireExists(String id) {
        if (!places.existsById(id)) {
            throw Errors.notFound("No place with id " + id);
        }
    }

    @Transactional
    public PlaceResponse create(PlaceRequest request) {
        if (places.existsById(request.id())) {
            throw Errors.conflict("A place with id " + request.id() + " already exists.");
        }
        checkLookups(request);
        Place place = new Place(request.id(), places.nextSortOrder());
        place.apply(request);
        return respond(places.saveAndFlush(place));
    }

    @Transactional
    public PlaceResponse update(String id, PlaceRequest request) {
        if (!id.equals(request.id())) {
            throw Errors.badRequest("A place's id cannot be changed.");
        }
        Place place = find(id);
        checkLookups(request);
        place.apply(request);
        return respond(places.saveAndFlush(place));
    }

    @Transactional
    public void delete(String id) {
        places.delete(find(id));
    }

    @Transactional
    public ObservationResponse addObservation(String placeId, ObservationRequest request) {
        requireExists(placeId);
        Observation observation = new Observation(placeId);
        observation.apply(request);
        return ObservationResponse.of(observations.save(observation));
    }

    @Transactional
    public ObservationResponse updateObservation(long id, ObservationRequest request) {
        Observation observation = findObservation(id);
        observation.apply(request);
        return ObservationResponse.of(observation);
    }

    @Transactional
    public void deleteObservation(long id) {
        observations.delete(findObservation(id));
    }

    private void checkLookups(PlaceRequest request) {
        if (!catalogue.exists("district", request.districtId())) throw Errors.badRequest("Unknown district " + request.districtId());
        if (!catalogue.exists("place_category", request.categoryId())) throw Errors.badRequest("Unknown category " + request.categoryId());
        if (request.eraId() != null && !request.eraId().isBlank() && !catalogue.exists("era", request.eraId())) {
            throw Errors.badRequest("Unknown era " + request.eraId());
        }
        if (request.dynasties() != null) {
            if (request.dynasties().stream().distinct().count() != request.dynasties().size()) {
                throw Errors.badRequest("A dynasty is listed twice.");
            }
            for (String dynasty : request.dynasties()) {
                if (!catalogue.exists("dynasty", dynasty)) throw Errors.badRequest("Unknown dynasty " + dynasty);
            }
        }
    }

    private Place find(String id) {
        return places.findById(id).orElseThrow(() -> Errors.notFound("No place with id " + id));
    }

    private Observation findObservation(long id) {
        return observations.findById(id).orElseThrow(() -> Errors.notFound("No observation with id " + id));
    }

    private record Labels(String type, String district, String districtKn, String division, String era) {
    }

    private PlaceResponse respond(Place p) {
        Labels labels = jdbc.sql("""
                select c.name as type, d.name as district, d.name_kn, v.name as division, e.name as era
                  from place_category c, district d join division v on v.id = d.division_id
                  left join era e on e.id = ?
                 where c.id = ? and d.id = ?
                """).params(p.getEraId(), p.getCategoryId(), p.getDistrictId())
                .query((rs, n) -> new Labels(rs.getString("type"), rs.getString("district"), rs.getString("name_kn"),
                        rs.getString("division"), rs.getString("era"))).single();
        List<Ref> dynasties = p.getDynasties().isEmpty() ? List.of() : jdbc.sql(
                        "select id, name from dynasty where id in (:ids)").param("ids", p.getDynasties())
                .query((rs, n) -> new Ref(rs.getString("id"), rs.getString("name"))).list().stream()
                .sorted((a, b) -> p.getDynasties().indexOf(a.id()) - p.getDynasties().indexOf(b.id())).toList();
        List<Observation> found = observations.findByPlaceIdInOrderByObservedOnDescIdDesc(List.of(p.getId()));
        // Lists are copied while the database session is still open.
        return new PlaceResponse(p.getId(), p.getName(), p.getNameKn(), labels.type(), p.getCategoryId(),
                labels.district(), p.getDistrictId(), labels.districtKn(), labels.division(), p.getDistrictConflict(),
                labels.era(), p.getEraId(), p.getPeriodLabel(), p.getBuiltFrom(), p.getBuiltTo(), dynasties,
                p.getProtection(), p.isUnesco(), p.getTown(), p.getWikipediaUrl(), p.getWikidataId(), p.isFeatured(),
                p.getSummary(), p.getArchitecture(), p.getEnvironment(), p.getCoordinates(), p.getVisit(),
                withoutPhoto(p.getTeamVisit()), Condition.of(found), List.copyOf(p.getHistory()), List.copyOf(p.getCulture()),
                List.copyOf(p.getImages()), List.copyOf(p.getSources()));
    }

    /** The team's own photographs are shown only to the administrator (see /api/admin/team-photos). */
    private static TeamVisit withoutPhoto(TeamVisit visit) {
        return visit == null ? null
                : new TeamVisit(visit.date(), visit.time(), visit.latitude(), visit.longitude(), null);
    }
}
