import { pool } from "../../configs/db.config.js";
import type { TravelProfile } from "./travel-profile.types.js";
import type {
    CreateTravelProfileInput,
    UpdateTravelProfileInput,
} from "./travel-profile.validation.js";

export const findTravelProfileByUserId = async (userId: string): Promise<TravelProfile | null> => {
    const query = `
        SELECT *
        FROM travel_profiles
        WHERE user_id = $1
        LIMIT 1;
    `;

    const result = await pool.query<TravelProfile>(query, [userId]);
    return result.rows[0] ?? null;
};

export const createTravelProfile = async (
    userId: string,
    data: CreateTravelProfileInput,
): Promise<TravelProfile> => {
    const query = `
        INSERT INTO travel_profiles (
            user_id,
            travel_style,
            interests,
            preferred_trip_types,
            preferred_budget,
            preferred_destinations,
            preferred_pace,
            travel_bio,
            languages_spoken,
            accommodation_preference
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *;
    `;

    const result = await pool.query<TravelProfile>(query, [
        userId,
        data.travel_style,
        data.interests,
        data.preferred_trip_types,
        data.preferred_budget,
        data.preferred_destinations,
        data.preferred_pace,
        data.travel_bio ?? null,
        data.languages_spoken,
        data.accommodation_preference ?? null,
    ]);

    return result.rows[0];
};

export const updateTravelProfile = async (
    userId: string,
    data: UpdateTravelProfileInput,
): Promise<TravelProfile | null> => {
    const entries = Object.entries(data).filter(([, value]) => value !== undefined);

    if (entries.length === 0) {
        return findTravelProfileByUserId(userId);
    }

    const setClauses = entries.map(([key], idx) => `${key} = $${idx + 2}`);
    const values = entries.map(([, value]) => value);

    const query = `
        UPDATE travel_profiles
        SET ${setClauses.join(", ")}, updated_at = NOW()
        WHERE user_id = $1
        RETURNING *;
    `;

    const result = await pool.query<TravelProfile>(query, [userId, ...values]);
    return result.rows[0] ?? null;
};
