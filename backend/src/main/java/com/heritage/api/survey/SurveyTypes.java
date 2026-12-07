package com.heritage.api.survey;

public final class SurveyTypes {

    private SurveyTypes() {
    }

    public enum QuestionType {
        /** One of the listed options. */
        CHOICE,
        /** A whole number from 1 to 5. */
        RATING,
        /** Free text. Never shown publicly. */
        TEXT
    }

    /** The groups identified as stakeholders by the project. */
    public enum RespondentType {
        LOCAL_PERSON, VISITOR, GUIDE_OR_SHOPKEEPER, AUTHORITY, OTHER
    }
}
