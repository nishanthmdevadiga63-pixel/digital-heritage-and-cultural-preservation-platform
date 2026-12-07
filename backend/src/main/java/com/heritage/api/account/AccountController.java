package com.heritage.api.account;

import java.util.List;
import java.util.Map;

import com.heritage.api.account.AccountDtos.CodeRequest;
import com.heritage.api.account.AccountDtos.CodeSent;
import com.heritage.api.account.AccountDtos.Insights;
import com.heritage.api.account.AccountDtos.Member;
import com.heritage.api.account.AccountDtos.ProfileRequest;
import com.heritage.api.account.AccountDtos.Session;
import com.heritage.api.account.AccountDtos.TeamPhoto;
import com.heritage.api.account.AccountDtos.VerifyRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
class AccountController {

    private final AccountService accounts;

    AccountController(AccountService accounts) {
        this.accounts = accounts;
    }

    @PostMapping("/api/auth/code")
    CodeSent sendCode(@Valid @RequestBody CodeRequest request) {
        return accounts.sendCode(request.phone());
    }

    @PostMapping("/api/auth/verify")
    Session verify(@Valid @RequestBody VerifyRequest request) {
        return accounts.verify(request.phone(), request.code());
    }

    @PostMapping("/api/auth/sign-out")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void signOut(@RequestHeader(name = "Authorization", required = false) String header) {
        if (header != null && header.startsWith("Bearer ")) {
            accounts.signOut(header.substring(7).trim());
        }
    }

    @GetMapping("/api/me")
    Member me(@AuthenticationPrincipal SignedIn member) {
        return accounts.member(member.id());
    }

    @PutMapping("/api/me/profile")
    Member saveProfile(@AuthenticationPrincipal SignedIn member, @Valid @RequestBody ProfileRequest request) {
        return accounts.saveProfile(member.id(), request);
    }

    /** Counts only: how many members and visits, from where, and which places are read most. */
    @GetMapping("/api/admin/insights")
    Insights insights() {
        return accounts.insights();
    }

    /** The project team, for the administrator only. */
    @GetMapping("/api/admin/team")
    Map<String, Object> team(@Value("${app.team.institution}") String institution,
            @Value("${app.team.members}") List<String> members, @Value("${app.team.guides}") List<String> guides) {
        return Map.of("institution", institution, "members", members, "guides", guides);
    }

    /** One visit to the site. Anonymous: only the day's total goes up. */
    @PostMapping("/api/track/visit")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void visit() {
        accounts.countVisit();
    }

    @PostMapping("/api/track/places/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void placeView(@PathVariable String id) {
        accounts.countPlaceView(id);
    }

    /** The team's own field-visit photographs are shown only on the administrator's profile. */
    @GetMapping("/api/admin/team-photos")
    List<TeamPhoto> teamPhotos() {
        return accounts.teamPhotos();
    }

    @GetMapping("/api/admin/team-photos/{file:[A-Za-z0-9][A-Za-z0-9._-]*\\.(?:jpg|jpeg|png|webp)}")
    ResponseEntity<Resource> teamPhoto(@PathVariable String file) {
        Resource photo = new ClassPathResource("team-photos/" + file);
        if (!accounts.isTeamPhoto(file) || !photo.exists()) {
            return ResponseEntity.notFound().build();
        }
        MediaType type = file.endsWith(".png") ? MediaType.IMAGE_PNG
                : file.endsWith(".webp") ? MediaType.parseMediaType("image/webp") : MediaType.IMAGE_JPEG;
        return ResponseEntity.ok().contentType(type).cacheControl(CacheControl.noStore()).body(photo);
    }
}
