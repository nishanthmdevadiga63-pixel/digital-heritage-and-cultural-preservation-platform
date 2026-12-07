package com.heritage.api.place;

import java.net.URI;
import java.security.Principal;
import java.util.Map;

import com.heritage.api.place.PlaceDtos.ObservationRequest;
import com.heritage.api.place.PlaceDtos.ObservationResponse;
import com.heritage.api.place.PlaceDtos.PlaceRequest;
import com.heritage.api.place.PlaceDtos.PlaceResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
class AdminPlaceController {

    private final PlaceService service;

    AdminPlaceController(PlaceService service) {
        this.service = service;
    }

    /** Lets a client check that a login works. */
    @GetMapping("/me")
    Map<String, String> me(Principal principal) {
        return Map.of("username", principal.getName());
    }

    @PostMapping("/places")
    ResponseEntity<PlaceResponse> create(@Valid @RequestBody PlaceRequest request) {
        PlaceResponse created = service.create(request);
        return ResponseEntity.created(URI.create("/api/places/" + created.id())).body(created);
    }

    @PutMapping("/places/{id}")
    PlaceResponse update(@PathVariable String id, @Valid @RequestBody PlaceRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/places/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable String id) {
        service.delete(id);
    }

    @PostMapping("/places/{id}/observations")
    @ResponseStatus(HttpStatus.CREATED)
    ObservationResponse addObservation(@PathVariable String id, @Valid @RequestBody ObservationRequest request) {
        return service.addObservation(id, request);
    }

    @PutMapping("/observations/{id}")
    ObservationResponse updateObservation(@PathVariable long id, @Valid @RequestBody ObservationRequest request) {
        return service.updateObservation(id, request);
    }

    @DeleteMapping("/observations/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteObservation(@PathVariable long id) {
        service.deleteObservation(id);
    }
}
