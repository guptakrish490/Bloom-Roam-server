export type PreferredBudget = "low" | "moderate" | "luxury";
export type PreferredPace = "relaxed" | "balanced" | "fast_paced";
export type AccommodationPreference = "hostel" | "hotel" | "homestay" | "any";

export interface TravelProfile {
    user_id: string;
    travel_style: string[];
    interests: string[];
    preferred_trip_types: string[];
    preferred_budget: PreferredBudget;
    preferred_destinations: string[];
    preferred_pace: PreferredPace;
    travel_bio: string | null;
    languages_spoken: string[];
    accommodation_preference: AccommodationPreference | null;
    created_at: Date;
    updated_at: Date;
}
