import axios from "axios";
import { apiClient } from "../api/apiClient";
import type { Car } from '../models/Car';
import type { Feature } from "../models/Feature";
import type { CarPhoto } from "../models/CarPhoto";
import type { CarFormValues } from "../models/CarFormValues";
import type { CarQuery } from "../models/CarQuery";
import type { PagedResult } from "../models/PagedResult";

function createServiceError(error: unknown, message: string) : Error {
    if(axios.isAxiosError(error)) {
        if(error.request) {
            return new Error(
                `${message} Brak odpowiedzi z serwera.`,
                { cause: error }
            );
        }

        if(error.response) {
            return new Error(
                `${message} Status HTTP: ${error.response.status}.`,
                { cause: error }
            );
        }

        return new Error(
            `${message} ${error.message}`,
            { cause: error }
        );
    }

    return new Error(message, { cause : error } );
}

// GET /api/cars
export async function getCars(query: CarQuery, signal?: AbortSignal): Promise<PagedResult<Car>> {
    try {
        const params = new URLSearchParams();
        params.set("pageNumber", String(query.pageNumber));
        params.set("pageSize", String(query.pageSize));
        if (query.search.trim()) {
            params.set("search", query.search.trim());
        }
        if (query.fuelType) {
            params.set("fuelType", query.fuelType);
        }
        if (query.bodyType) {
            params.set("bodyType", query.bodyType);
        }
        if (query.sortBy) {
            params.set("sortBy", query.sortBy);
        }
        if (query.sortDirection) {
            params.set("sortDirection", query.sortDirection);
        }
        for (const featureId of query.featureIds) {
            params.append("featureIds", featureId);
        }

        const response = await apiClient.get<PagedResult<Car>>(`/cars?${params.toString()}`, { signal });
        return response.data;
    }
    catch(error) {
        if(axios.isCancel(error)) {
            throw error;
        }
        throw createServiceError(error, "Nie udało się pobrać samochodów.");
    }
}

// GET /api/cars/{id}
export async function getCarsById(id: string, signal?: AbortSignal): Promise<Car> {
    try {
        const response = await apiClient.get<Car>(`/cars/${id}`, { signal });
        return response.data;
    }
    catch(error) {
        if(axios.isCancel(error)) {
            throw error;
        }
        throw createServiceError(error, "Nie udało się pobrać samochodu.");
    }
}

// GET /api/features
export async function getFeatures(signal?: AbortSignal): Promise<Feature[]> {
    try {
        const response = await apiClient.get<Feature[]>('/features', { signal });
        return response.data;
    }
    catch(error) {
        if(axios.isCancel(error)) {
            throw error;
        }
        throw createServiceError(error, "nie udało się pobrać wyposażeń samochodów.")
    }
}


// POST /api/cars
export async function createCar(values: CarFormValues): Promise<Car> {
    try {
        const { featureIds, ...carData } = values;

        const response = await apiClient.post<Car>(`/cars`, carData );
        const createdCar = response.data;

        await updateCarFeatures(createdCar.id, featureIds);

        return getCarsById(createdCar.id);
    }
    catch (error) { 
        throw createServiceError(error, "Nie udało się stworzyć samochodu.");
    }
}

// PUT /api/cars/{id}
export async function updateCar(id: string, values: CarFormValues): Promise<void> {
    try {
        const {featureIds, ...carData } = values

        await apiClient.put(`/cars/${id}`, carData);
        await updateCarFeatures(id, featureIds);
    }
    catch(error) {
        throw createServiceError(error, "Nie udało się zaktualizować samochodu.");
    }
}

// DELETE /api/cars/{id}
export async function deleteCar(id: string): Promise<void> {
    try {
        await apiClient.delete<Car>(`/cars/${id}`);
    }
    catch(error) {
        throw createServiceError(error, "Nie udało się usunąć samochodu.");
    }
}

// PUT /api/cars/{id}/features
export async function updateCarFeatures(carId: string, featureIds: string[]): Promise<void> {
    try {
        await apiClient.put(`/cars/${carId}/features`, {featureIds});
    } 
    catch (error) {
        throw createServiceError(error, "Nie udało się zaktualizować wyposażenia.");
    }
}

// POST /api/cars/{id}/photos

export async function uploadCarPhoto(carId: string, file: File): Promise<CarPhoto> {
    try {
        const formData = new FormData();

        formData.append("file", file);
        const response = await apiClient.post<CarPhoto>(`/cars/${carId}/photos`,
        formData);
        return response.data;
    } 
    catch (error) {
        throw createServiceError(error, "Nie udało się wysłać zdjęcia.");
    }
}

export async function deleteCarPhoto(carId: string, photoId: string): Promise<void> {
    try {
        await apiClient.delete(`/cars/${carId}/photos/${photoId}`);
    } catch (error) {
        throw createServiceError(error, "Nie udało się usunąć zdjęcia.");
    }
}