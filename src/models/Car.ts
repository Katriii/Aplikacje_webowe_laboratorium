import type { CarPhoto } from "./CarPhoto";
import type { Feature } from "./Feature";

export interface Car {
    id: string;
    brand: string;
    model: string;
    productionDate: string;
    doorsNumber: number;
    luggageCapacity: number;
    engineCapacity: number;
    fuelType: number;
    averageFuelConsumption: number;
    bodyType: number;
    features: Feature[];
    photos: CarPhoto[];
}

export type NewCar = Omit<Car, 'id'>;