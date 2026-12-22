import { z } from "zod";

export const createTravelProfileSchema = z.object({
    travel_style: z.array(z.string().trim().min(1)).default([]),
    interests: z.array(z.string().trim().min(1)).default([]),
    preferred_trip_types: z.array(z.string().trim().min(1)).default([]),
    preferred_budget: z.enum(["low", "moderate", "luxury"]),
    preferred_destinations: z.array(z.string().trim().min(1)).default([]),
    preferred_pace: z.enum(["relaxed", "balanced", "fast_paced"]),
    travel_bio: z.string().trim().max(500).optional().nullable(),
    languages_spoken: z.array(z.string().trim().min(1)).default([]),
    accommodation_preference: z.enum(["hostel", "hotel", "homestay", "any"]).optional().nullable(),
});

export const updateTravelProfileSchema = createTravelProfileSchema.partial();

export type CreateTravelProfileInput = z.infer<typeof createTravelProfileSchema>;
export type UpdateTravelProfileInput = z.infer<typeof updateTravelProfileSchema>;
