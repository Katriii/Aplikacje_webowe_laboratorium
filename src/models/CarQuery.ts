export interface CarQuery {
    search: string;
    fuelType: string;
    bodyType: string;
    featureIds: string[];
    sortBy: string;
    sortDirection: string;
    pageNumber: number;
    pageSize: number;
}