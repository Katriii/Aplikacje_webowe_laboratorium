import type { CarQuery } from "../models/CarQuery"

export const queryKeys = {
    cars: (query: CarQuery) => ["cars", query] as const,
    car: (id: string) => ['car', id] as const,
    features: ['features'] as const
}

