package com.heritage.api.account;

import java.time.OffsetDateTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AccountDtos {

    /** A ten-digit Indian mobile number, without +91. */
    static final String PHONE = "[6-9][0-9]{9}";

    private AccountDtos() {
    }

    public record CodeRequest(
            @NotBlank @Pattern(regexp = PHONE, message = "enter a 10-digit mobile number") String phone) {
    }

    /** In test mode every number shares one fixed code, given here so the sign-in page can show it. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record CodeSent(boolean sent, boolean testMode, String testCode) {
    }

    public record VerifyRequest(
            @NotBlank @Pattern(regexp = PHONE, message = "enter a 10-digit mobile number") String phone,
            @NotBlank @Pattern(regexp = "[0-9]{4}", message = "enter the 4-digit code") String code) {
    }

    public record Session(String token, OffsetDateTime expiresAt, Member member) {
    }

    public record ProfileRequest(
            @NotBlank @Size(min = 2, max = 100) String fullName,
            @NotBlank @Size(max = 40) String nativeDistrictId,
            @Size(max = 120) String nativeTown,
            @Size(max = 60) String nativePlaceId) {
    }

    public record Ref(String id, String name, String nameKn) {
    }

    /** A member as they see themselves. profileComplete is false until a name and native district are set. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Member(long id, String phone, String role, String fullName, Ref nativeDistrict,
            String nativeTown, Ref nativePlace, boolean profileComplete, OffsetDateTime createdAt,
            OffsetDateTime lastLoginAt) {
    }

    /** Totals for the administrator. No names or numbers of members, only counts. */
    public record Insights(MemberCounts members, VisitCounts visits, SurveyCounts surveys,
            List<DayCount> visitsByDay, List<DayCount> joinsByDay, List<Count> membersByDistrict,
            List<Count> mostViewedPlaces, List<Count> viewsByDistrict, List<Count> surveysByRespondent,
            List<Count> surveysByPlace) {
    }

    public record MemberCounts(int total, int profilesComplete, int joinedLast7Days, int joinedPrevious7Days,
            int signedInToday, int signedInLast7Days, int districtsRepresented) {
    }

    public record VisitCounts(long total, int today, int last7Days, int previous7Days, int last30Days,
            long placeViews, int placesViewed, int placesInCatalogue) {
    }

    public record SurveyCounts(long total, int last30Days, int placesCovered) {
    }

    /** One day's total, oldest first; days with nothing are given as zero, not left out. */
    public record DayCount(String day, long count) {
    }

    public record Count(String id, String name, long count) {
    }

    /** One team field-visit photograph, for the administrator's profile. */
    public record TeamPhoto(String placeId, String placeName, String date, String time, double lat, double lon,
            String file) {
    }
}
