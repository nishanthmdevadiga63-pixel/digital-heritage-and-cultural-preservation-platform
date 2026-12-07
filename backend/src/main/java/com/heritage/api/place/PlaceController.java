package com.heritage.api.place;

import java.time.Duration;
import java.util.List;

import com.heritage.api.place.PlaceDtos.Page;
import com.heritage.api.place.PlaceDtos.PlaceResponse;
import com.heritage.api.place.PlaceDtos.PlaceSummary;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/places")
class PlaceController {

    /** Content changes rarely; a short public cache spares a sleeping free server. */
    private static final CacheControl CACHE = CacheControl.maxAge(Duration.ofMinutes(5)).cachePublic();

    private final PlaceService service;

    PlaceController(PlaceService service) {
        this.service = service;
    }

    /** Search and filter, one page at a time. */
    @GetMapping
    ResponseEntity<Page<PlaceSummary>> search(@RequestParam(required = false) String q,
            @RequestParam(required = false) String district,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String dynasty,
            @RequestParam(required = false) String era,
            @RequestParam(required = false) Boolean unesco,
            @RequestParam(required = false) Boolean visited,
            @RequestParam(required = false) String sort,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "24") int size) {
        return ResponseEntity.ok().cacheControl(CACHE).body(service.search(
                new PlaceSearch.Filter(q, district, category, dynasty, era, unesco, visited), sort, page, size));
    }

    /** Every place in short form, for the map. */
    @GetMapping("/all")
    ResponseEntity<List<PlaceSummary>> all() {
        return ResponseEntity.ok().cacheControl(CACHE).body(service.all());
    }

    /** Places near a point, such as the visitor's own position. */
    @GetMapping("/near")
    List<PlaceSummary> near(@RequestParam double lat, @RequestParam double lon,
            @RequestParam(defaultValue = "50") double radiusKm, @RequestParam(defaultValue = "8") int limit) {
        return service.nearPoint(lat, lon, radiusKm, limit);
    }

    @GetMapping("/{id}")
    ResponseEntity<PlaceResponse> get(@PathVariable String id) {
        return ResponseEntity.ok().cacheControl(CACHE).body(service.get(id));
    }

    @GetMapping("/{id}/nearby")
    ResponseEntity<List<PlaceSummary>> nearby(@PathVariable String id,
            @RequestParam(defaultValue = "60") double radiusKm, @RequestParam(defaultValue = "6") int limit) {
        return ResponseEntity.ok().cacheControl(CACHE).body(service.nearPlace(id, radiusKm, limit));
    }
}
