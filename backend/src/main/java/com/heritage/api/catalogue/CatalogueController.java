package com.heritage.api.catalogue;

import java.time.Duration;
import java.util.List;

import com.heritage.api.catalogue.CatalogueDtos.Category;
import com.heritage.api.catalogue.CatalogueDtos.District;
import com.heritage.api.catalogue.CatalogueDtos.Dynasty;
import com.heritage.api.catalogue.CatalogueDtos.Era;
import com.heritage.api.catalogue.CatalogueDtos.Lookups;
import com.heritage.api.catalogue.CatalogueDtos.Stats;
import com.heritage.api.common.Errors;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Districts, kinds of place, periods and dynasties, each with its number of places. */
@RestController
@RequestMapping("/api")
class CatalogueController {

    private static final CacheControl CACHE = CacheControl.maxAge(Duration.ofMinutes(10)).cachePublic();

    private final CatalogueRepository catalogue;

    CatalogueController(CatalogueRepository catalogue) {
        this.catalogue = catalogue;
    }

    @GetMapping("/lookups")
    ResponseEntity<Lookups> lookups() {
        return cached(new Lookups(catalogue.districts(), catalogue.categories(), catalogue.eras(),
                catalogue.dynasties(), catalogue.stats()));
    }

    @GetMapping("/districts")
    ResponseEntity<List<District>> districts() {
        return cached(catalogue.districts());
    }

    @GetMapping("/districts/{id}")
    ResponseEntity<District> district(@PathVariable String id) {
        return cached(catalogue.district(id).orElseThrow(() -> Errors.notFound("No district with id " + id)));
    }

    @GetMapping("/dynasties")
    ResponseEntity<List<Dynasty>> dynasties() {
        return cached(catalogue.dynasties());
    }

    @GetMapping("/dynasties/{id}")
    ResponseEntity<Dynasty> dynasty(@PathVariable String id) {
        return cached(catalogue.dynasty(id).orElseThrow(() -> Errors.notFound("No dynasty with id " + id)));
    }

    @GetMapping("/eras")
    ResponseEntity<List<Era>> eras() {
        return cached(catalogue.eras());
    }

    @GetMapping("/categories")
    ResponseEntity<List<Category>> categories() {
        return cached(catalogue.categories());
    }

    @GetMapping("/stats")
    ResponseEntity<Stats> stats() {
        return cached(catalogue.stats());
    }

    private static <T> ResponseEntity<T> cached(T body) {
        return ResponseEntity.ok().cacheControl(CACHE).body(body);
    }
}
