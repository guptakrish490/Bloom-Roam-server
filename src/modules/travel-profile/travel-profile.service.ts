import { AppError } from "../../shared/errors/AppError.js";
import * as travelProfileRepo from "./travel-profile.repository.js";
import type { TravelProfile } from "./travel-profile.types.js";
import type {
    CreateTravelProfileInput,
    UpdateTravelProfileInput,
} from "./travel-profile.validation.js";

export const createTravelProfileService = async (
    userId: string,
    data: CreateTravelProfileInput,
): Promise<TravelProfile> => {
    const existing = await travelProfileRepo.findTravelProfileByUserId(userId);
    if (existing) {
        throw new AppError(409, "Travel profile already exists.", "TRAVEL_PROFILE_EXISTS");
    }

    return travelProfileRepo.createTravelProfile(userId, data);
};

export const getMyTravelProfileService = async (userId: string): Promise<TravelProfile> => {
    const profile = await travelProfileRepo.findTravelProfileByUserId(userId);
    if (!profile) {
        throw new AppError(404, "Travel profile not found.", "TRAVEL_PROFILE_NOT_FOUND");
    }

    return profile;
};

export const updateTravelProfileService = async (
    userId: string,
    data: UpdateTravelProfileInput,
): Promise<TravelProfile> => {
    const updated = await travelProfileRepo.updateTravelProfile(userId, data);
    if (!updated) {
        throw new AppError(404, "Travel profile not found.", "TRAVEL_PROFILE_NOT_FOUND");
    }

    return updated;
};
