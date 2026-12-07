package com.heritage.api.account;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.Optional;

import com.heritage.api.account.AccountDtos.CodeSent;
import com.heritage.api.account.AccountDtos.Insights;
import com.heritage.api.account.AccountDtos.Member;
import com.heritage.api.account.AccountDtos.ProfileRequest;
import com.heritage.api.account.AccountDtos.Session;
import com.heritage.api.account.AccountDtos.TeamPhoto;
import com.heritage.api.common.Errors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Sign-in with a mobile number and a one-time code.
 * No SMS service is connected yet: while app.auth.fixed-code is set, that code works for every number.
 */
@Service
public class AccountService {

    private static final Logger log = LoggerFactory.getLogger(AccountService.class);
    private static final Duration SESSION_LENGTH = Duration.ofDays(30);

    private static final int ADMIN_FAILURES = 5;
    private static final Duration ADMIN_LOCK = Duration.ofHours(1);

    private final AccountRepository accounts;
    private final String fixedCode;
    // When set, administrator numbers need this code instead of the shared test code.
    private final String adminCode;
    // Wrong codes per administrator number, across every network: guessing is slowed wherever it comes from.
    private final Map<String, Failures> adminFailures = new ConcurrentHashMap<>();

    private record Failures(int count, Instant until) {
    }
    private final SecureRandom random = new SecureRandom();

    AccountService(AccountRepository accounts, @Value("${app.auth.fixed-code:}") String fixedCode,
            @Value("${app.auth.admin-code:}") String adminCode) {
        this.accounts = accounts;
        this.fixedCode = fixedCode.trim();
        this.adminCode = adminCode.trim();
        if (!this.adminCode.isEmpty() && !this.adminCode.matches("[0-9]{4}")) {
            throw new IllegalStateException("AUTH_ADMIN_CODE must be exactly 4 digits.");
        }
        if (this.fixedCode.isEmpty()) {
            log.warn("Sign-in is OFF: no SMS service is connected and app.auth.fixed-code is empty.");
        }
        else {
            log.warn("Sign-in TEST MODE: the code {} works for every number. Do not use this in production.",
                    this.fixedCode);
        }
    }

    public CodeSent sendCode(String phone) {
        if (fixedCode.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Sign-in is not available yet.");
        }
        // An SMS gateway would send a random code here. In test mode the fixed code stands in for it,
        // except for the administrator when a private admin code is set: that one is never shown.
        if (!adminCode.isEmpty() && accounts.isAdminPhone(phone)) {
            return new CodeSent(true, false, null);
        }
        return new CodeSent(true, true, fixedCode);
    }

    @Transactional
    public Session verify(String phone, String code) {
        if (fixedCode.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Sign-in is not available yet.");
        }
        boolean admin = !adminCode.isEmpty() && accounts.isAdminPhone(phone);
        if (admin) {
            Failures failures = adminFailures.get(phone);
            if (failures != null && failures.count() >= ADMIN_FAILURES && Instant.now().isBefore(failures.until())) {
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many wrong codes for this number. Try again in an hour.");
            }
        }
        String expected = admin ? adminCode : fixedCode;
        if (!MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8), code.getBytes(StandardCharsets.UTF_8))) {
            if (admin) {
                Instant now = Instant.now();
                adminFailures.merge(phone, new Failures(1, now.plus(ADMIN_LOCK)), (old, fresh) ->
                        now.isAfter(old.until()) ? fresh : new Failures(old.count() + 1, now.plus(ADMIN_LOCK)));
            }
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "That code is not right. Check it and try again.");
        }
        if (admin) {
            adminFailures.remove(phone);
        }
        long id = accounts.findOrCreate(phone);
        accounts.touchLogin(id);
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        OffsetDateTime expires = OffsetDateTime.now().plus(SESSION_LENGTH);
        accounts.createSession(hash(token), id, expires);
        return new Session(token, expires, accounts.member(id).orElseThrow());
    }

    public Optional<SignedIn> signedIn(String token) {
        return accounts.session(hash(token));
    }

    public void signOut(String token) {
        accounts.deleteSession(hash(token));
    }

    public Member member(long id) {
        return accounts.member(id).orElseThrow(() -> Errors.notFound("No such member."));
    }

    @Transactional
    public Member saveProfile(long id, ProfileRequest request) {
        String district = request.nativeDistrictId().trim();
        if (!accounts.districtExists(district)) {
            throw Errors.badRequest("Choose your native district from the list.");
        }
        String place = blankToNull(request.nativePlaceId());
        if (place != null && !accounts.placeExists(place)) {
            throw Errors.badRequest("That heritage place is not in the catalogue.");
        }
        accounts.saveProfile(id, request.fullName().trim(), district, blankToNull(request.nativeTown()), place);
        return member(id);
    }

    public Insights insights() {
        return accounts.insights();
    }

    public void countVisit() {
        accounts.countVisit();
    }

    public void countPlaceView(String placeId) {
        if (!accounts.countPlaceView(placeId)) {
            throw Errors.notFound("No such place.");
        }
    }

    public List<TeamPhoto> teamPhotos() {
        return accounts.teamPhotos();
    }

    public boolean isTeamPhoto(String file) {
        return accounts.isTeamPhoto(file);
    }

    static String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));
        }
        catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
