package com.heritage.api.account;

/** The member behind a request that carried a valid session token. */
public record SignedIn(long id, String phone, String role) {

    public boolean isAdmin() {
        return "ADMIN".equals(role);
    }
}
