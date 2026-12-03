import { keepPreviousData, useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import { queryKeys } from "../queries/queryKeys";
import { Link, useSearchParams } from "react-router";
import { getCars, deleteCar, getFeatures } from "../services/carService";
import { useCarUiStore } from '../stores/useCarUiStore';
import { useAuthStore } from "../stores/useAuthStore";
import type { CarQuery } from "../models/CarQuery";

function setOrDelete(params: URLSearchParams, key: string, value: string) {
    if (value) {
        params.set(key, value);
    }
    else {
        params.delete(key);
    }
}

export default function CarsPage() {
    const [searchParams, setSearchParams] = useSearchParams();

    const query: CarQuery = {
        search: searchParams.get("search") ?? "",
        fuelType: searchParams.get("fuelType") ?? "",
        bodyType: searchParams.get("bodyType") ?? "",
        featureIds: searchParams.getAll("featureIds"),
        sortBy: searchParams.get("sortBy") ?? "brand",
        sortDirection: searchParams.get("sortDirection") ?? "asc",
        pageNumber: Number( searchParams.get("pageNumber") ?? 1),
        pageSize: Number(searchParams.get("pageSize") ?? 10)
    };
    
    const queryClient = useQueryClient();
    const {data, isPending, isError, error, isFetching, isPlaceholderData} = useQuery({
        queryKey: queryKeys.cars(query), 
        queryFn: ({ signal }) => getCars(query, signal),
        placeholderData: keepPreviousData
    });

    const {data: features = []} = useQuery({
        queryKey: queryKeys.features,
        queryFn: ({ signal }) => getFeatures(signal),
    });

    const cars = data?.items ?? [];
    const totalPages = data?.totalPages ?? 1;

    const user = useAuthStore((state) => state.user);
    
    const searchTerm = useCarUiStore((state) => state.searchTerm);
    const setSearchTerm = useCarUiStore((state) => state.setSearchTerm);
    const normalizedSearch = searchTerm.trim().toLowerCase();

    const showFavoritesOnly = useCarUiStore((state) => state.showFavoritesOnly);
    const setShowFavoritesOnly = useCarUiStore((state) => state.setShowFavoritesOnly);

    const favoriteCarIdsByUser = useCarUiStore((state) => state.favoriteCarIdsByUser);
    const favoriteCarIds = user ? favoriteCarIdsByUser[user.id] ?? [] : [];

    // const visibleCars = cars.filter((car) => {
    //     const matchesSearch = car.brand.toLowerCase().includes(normalizedSearch) || car.model.toLowerCase().includes(normalizedSearch);
    //     const matchesFavorite = !showFavoritesOnly || favoriteCarIds.includes(car.id);

    //     return (matchesSearch && matchesFavorite);
    // })

    const visibleCars = showFavoritesOnly ? cars.filter((car) => favoriteCarIds.includes(car.id)) : cars;

    const toggleFavorite = useCarUiStore((state) => state.toggleFavorite);
    const removeFavorite = useCarUiStore((state) => state.removeFavorite);

    function isFavorite(id: string): boolean {
        return favoriteCarIds.includes(id);
    }

    function updateQueryParams(changes: Partial<CarQuery>) {
        const next = new URLSearchParams(searchParams);
        const updated = {...query, ...changes};
        setOrDelete(next, "search", updated.search);
        setOrDelete(next, "fuelType", updated.fuelType);
        setOrDelete(next, "bodyType", updated.bodyType);
        setOrDelete(next, "sortBy", updated.sortBy);
        setOrDelete(next, "sortDirection", updated.sortDirection);
        next.set("pageNumber", String(updated.pageNumber));
        next.set("pageSize", String(updated.pageSize));
        next.delete("featureIds");
        for (const featureId of updated.featureIds) {
            next.append("featureIds", featureId);
        }
        setSearchParams(next);
    }    

    const deleteMutation = useMutation({
        mutationFn: deleteCar,
        onSuccess: (_data, deletedCarId) => {
            if (user) {
                removeFavorite(user.id, deletedCarId);
            }
            queryClient.invalidateQueries({
                queryKey: ["cars"]
            });
        }
    });

    async function onDeleteCar(id: string) {
        const confirmed = window.confirm("Czy na pewno chcesz usunąć ten samochód?")
        if(!confirmed) {
            return;
        }
        else {
            deleteMutation.mutate(id);
            if (user) {removeFavorite(user.id, id)};
            // setCars(cars.filter((car) => car.id !== id))
        }
    }

    function toggleFeatureFilter(featureId: string) {
        const selected = query.featureIds.includes(featureId);
        const nextFeatureIds = selected ? query.featureIds.filter((id) => id !== featureId): [...query.featureIds, featureId];
        updateQueryParams({featureIds: nextFeatureIds, pageNumber: 1});
}

    if (isPending) {
        return (
            <section className="main-section">
                <p>Ładowanie danych...</p>
            </section>
        )
    }

    if (isError) {
        return (
            <section className="main-section">
                <p className="error-message">Wystąpił błąd: {error.message}</p>
                <br/>
                <Link className="form-back-btn" to={`/`}>Powrót do strony głównej</Link>
            </section> 
        )
    }

    if (cars.length === 0) {
        return <p>Nie znaleziono samochodów.</p>;
    }

    return (
        <section className="cars-page-layout">
            <div className="cars-left-side">
                <section className="cars-toolbar">
                    <div className="cars-form">
                        {/* Marka lub model */}
                        <div className="form-group">
                            <label className="form-search-label">Szukaj</label>
                            <input type="search" placeholder="Marka lub model..."
                                value={searchTerm} onChange={(event) =>
                                updateQueryParams({search: event.target.value, pageNumber: 1})}/>
                        </div>

                        <div className="cars-filter-row">
                            {/* Paliwo */}
                            <div className="col-md-2">
                                <label className="form-label">Paliwo</label>
                                <select className="form-select" value={query.fuelType}
                                    onChange={(event) => updateQueryParams({fuelType: event.target.value, pageNumber: 1})}>
                                    <option value="">Wszystkie</option>
                                    <option value="0">Petrol</option>
                                    <option value="1">Diesel</option>
                                    <option value="2">Hybrid</option>
                                    <option value="3">Electric</option>
                                    <option value="4">LPG</option>
                                </select>
                            </div>        
                            
                            {/* Nadwozie */}
                            <div className="col-md-2">
                                <label className="form-label">
                                Nadwozie
                                </label>
                                <select className="form-select" value={query.bodyType} 
                                    onChange={(event) => updateQueryParams({bodyType: event.target.value, pageNumber: 1})}>
                                    <option value="">Wszystkie</option>
                                    <option value="0">Hatchback</option>
                                    <option value="1">Sedan</option>
                                    <option value="2">Kombi</option>
                                    <option value="3">SUV</option>
                                    <option value="4">Roadster</option>
                                </select>
                            </div>
                        </div>

                        {/* Wyposażenie */}
                        <div className="cars-features">
                            <label className="form-label">Wyposażenie</label>
                            <div className="cars-features-box">
                                {features.map((feature) => (
                                    <label className="cars-check" key={feature.id}>
                                        <input className="form-check-input" type="checkbox"
                                            checked={query.featureIds.includes(feature.id)}
                                            onChange={() => toggleFeatureFilter(feature.id)}/>
                                        <span className="form-check-label">{feature.name}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div className="cars-filter-row">
                            {/* Sortowanie */}
                            <div className="col-md-2">
                            <label className="form-label">Sortuj po</label>
                            <select className="form-select" value={query.sortBy}
                                onChange={(event) => updateQueryParams({sortBy: event.target.value, pageNumber: 1})}>
                                <option value="brand">Marka</option>
                                <option value="model">Model</option>
                                <option value="productionDate">Data produkcji</option>
                                <option value="averageFuelConsumption">Spalanie</option>
                            </select>
                        </div>

                        {/* Kierunek */}
                        <div className="col-md-2">
                            <label className="form-label">Kierunek</label>
                            <select className="form-select" value={query.sortDirection}
                                onChange={(event) => updateQueryParams({sortDirection: event.target.value, pageNumber: 1})}>
                                <option value="asc">Rosnąco</option>
                                <option value="desc">Malejąco</option>
                            </select>
                        </div>
                        </div>

                        {/* Ulubione */}
                        <div className="form-group">
                            <label className="favorite-filter">
                            <input type="checkbox" checked={showFavoritesOnly}
                                onChange={(event) =>
                                    setShowFavoritesOnly(event.target.checked)}/>
                                Tylko ulubione
                            </label>
                        </div>
                    </div>
                </section>
            </div>

            <div className="cars-right-side">
                {isFetching && (
                <section className="main-section">
                    <p>Odświeżanie danych...</p>
                </section>
                )}

                {deleteMutation.isError && (
                    <section className="main-section">
                        <p className="error-message">{deleteMutation.error.message}</p>
                    </section>
                )}

                <div className="d-flex justify-content-between align-items-center mb-3">
                    <p className="mb-0">Wyników: {data?.totalCount ?? 0}</p>
                    <div className="d-flex align-items-center gap-2">
                        <label>Na stronie:</label>
                        <select className="form-select" style={{width: "auto"}} value={query.pageSize}
                            onChange={(event) => updateQueryParams({pageSize: Number(event.target.value), pageNumber: 1})}>
                            <option value="5">5</option>
                            <option value="10">10</option>
                            <option value="20">20</option>
                        </select>
                    </div>
                </div>

                <div>
                    {visibleCars.length === 0 ? (
                    <section className="main-section">
                        <p className="error-message">Brak samochodów spełniających kryteria.</p>
                    </section>
                ) : (
                    <section className="cars-list">
                    {visibleCars.map((car) => (
                        <article key={car.id} className="car-item">
                            <div className="car-item-header">
                                <h2 className="car-item-title">{car.brand} {car.model}</h2>
                                <button type="button" className="favorite-button"
                                    onClick={() => {if(user) {toggleFavorite(user.id, car.id)}}}>
                                    {isFavorite(car.id) ? "⭐" : "☆"}
                                </button>
                            </div>
                            <p>Rok produkcji: {car.productionDate}</p>
                            <p>Średnie spalanie: {car.averageFuelConsumption}L/100km</p>
                            <div className="car-item-actions">
                                <Link className="car-item-details-btn" to={`/cars/${car.id}`}>
                                    Szczegóły
                                </Link>
                                {" - "}
                                <button className="car-item-delete-btn" onClick={ () => onDeleteCar(car.id) }>
                                    Usuń
                                </button>
                            </div>
                        </article>
                    ))}
                    </section>
                )}
                </div>

                <div className="cars-page-buttons">
                    <button className="btn btn-outline-primary" type="button"
                        disabled={query.pageNumber <= 1 || isPlaceholderData}
                        onClick={() => updateQueryParams({pageNumber: query.pageNumber - 1})}>
                        Poprzednia strona
                    </button>

                    <span> Strona{" "} {data?.pageNumber ?? query.pageNumber} {" "}z{" "} {totalPages}</span>

                    <button className="btn btn-outline-primary" type="button"
                        disabled={query.pageNumber >= totalPages || isPlaceholderData}
                        onClick={() => updateQueryParams({pageNumber: query.pageNumber + 1})}>
                        Następna strona
                    </button>
                </div>
            </div>
        </section>
    )
}
