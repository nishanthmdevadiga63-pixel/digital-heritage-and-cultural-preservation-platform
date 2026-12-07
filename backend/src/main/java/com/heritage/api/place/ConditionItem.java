package com.heritage.api.place;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

/** What the team reports on. The labels match the website. */
public enum ConditionItem {
    CLEANLINESS("Cleanliness"),
    MAINTENANCE("Maintenance"),
    VISITOR_FACILITIES("Visitor facilities"),
    PROBLEMS_SEEN("Problems seen");

    private final String label;

    ConditionItem(String label) {
        this.label = label;
    }

    @JsonValue
    public String label() {
        return label;
    }

    @JsonCreator
    public static ConditionItem from(String value) {
        for (ConditionItem item : values()) {
            if (item.label.equalsIgnoreCase(value) || item.name().equalsIgnoreCase(value)) {
                return item;
            }
        }
        throw new IllegalArgumentException("Unknown condition item: " + value);
    }
}
