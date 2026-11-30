import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router";
import { getCarsById, deleteCarPhoto } from "../services/carService";
import { queryKeys } from "../queries/queryKeys";
import { useAuthStore } from "../stores/useAuthStore";
import { useCarUiStore } from "../stores/useCarUiStore";
import CarPhotoUpload from "../components/CarPhotoUpload";

export default function CarDetailsPage() {
    const { id } = useParams();
    const carId = id ?? "";

    const queryClient = useQueryClient();

    const user = useAuthStore((state) => state.user);
    const isAdmin = user?.roles.includes("Admin") ?? false;

    const favoriteCarIdsByUser = useCarUiStore(
        (state) => state.favoriteCarIdsByUser,
    );
    const toggleFavorite = useCarUiStore((state) => state.toggleFavorite);
    const favoriteCarIds = user ? (favoriteCarIdsByUser[user.id] ?? []) : [];

    // Tanstack
    const {data: car, isPending, isError, error} = useQuery({
        queryKey: queryKeys.car(carId),
        queryFn: ({ signal }) => getCarsById(carId, signal),
        enabled: Boolean(id),
    });

    const deletePhotoMutation = useMutation({
        mutationFn: (photoId: string) => deleteCarPhoto(carId, photoId),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: queryKeys.car(carId),
            });
        },
    });
    
    if (!id) {
        return (
        <section>
            <h1>Błąd</h1>
            <p className="error-message">Brak identyfikatora samochodu.</p>
            <Link className="form-back-btn" to="/cars">Wróć do listy</Link>
        </section>
        );
    }

    if (isPending) {
        return (
            <section className="main-section">
                <p>Ładowanie samochodu...</p>
            </section>
        )
    }

    if (isError) {
        return (
        <section>
            <h1>Błąd</h1>
            <p className="error-message">{error.message}</p>
            <Link className="form-back-btn" to="/cars">
            Wróć do listy
            </Link>
        </section>
        );
    }

    if (!car) {
        return (
        <section>
            <h1>Nie znaleziono samochodu</h1>
            <Link className="form-back-btn" to="/cars">
            Wróć do listy
            </Link>
        </section>
        );
    }

    const isFavorite = favoriteCarIds.includes(car.id);
    const mainPhoto = car.photos.find((photo) => photo.isMain) ?? car.photos[0];

    function handleDeletePhoto(photoId: string) {
        const confirmed = window.confirm("Czy na pewno chcesz usunąć to zdjęcie?");
        if (!confirmed) {
            return;
        }
        deletePhotoMutation.mutate(photoId);
    }

    return (
    <section className="details-page-layout">
        <div className="details-left-side">
            <div className="details-title-box d-flex align-items-center mb-4">
            <h1 className="details-title">
                {car.brand} {car.model}
            </h1>
            {/* Przycisk ulubionych. */}
            {user && (
                <button type="button" className="favorite-button"
                    onClick={() => {if(user) {toggleFavorite(user.id, car.id)}}}>
                    {isFavorite ? "⭐" : "☆"}
                </button>
            )}
            </div>
            {deletePhotoMutation.isError && (
            <p className="error-message">
                {deletePhotoMutation.error.message}
            </p>
            )}
            {mainPhoto ? (
            <div className="mb-4">
                <img
                className="img-fluid rounded shadow-sm"
                src={mainPhoto.url}
                alt={`${car.brand} ${car.model}`}
                style={{
                maxHeight: "420px",
                objectFit: "cover",
                width: "100%",
                }}
                />
            </div>
            ) : (
            <div>
                <p>Brak zdjęcia. </p><br/>
            </div>
            )}
            {/* Galeria zdjęć */}
            <div className="card mb-4">
                <div className="card-body">
                    <h2 className="section-title">Galeria zdjęć</h2>
                    {car.photos.length === 0 ? (
                        <p className="mb-0">Brak zdjęć samochodu.</p>
                    ) : (
                        <div className="row g-3">
                            {car.photos.map((photo) => (
                                <div className="col-6 col-md-4 col-lg-3" key={photo.id}>
                                    <div className="card h-100">
                                        <img className="card-img-top"
                                            src={photo.url}
                                            alt={`Zdjęcie ${car.brand} ${car.model}`}
                                            style={{height: "150px", objectFit: "cover"}}/>
                                        <div className="main-photo-text">
                                            {/* Informacja,
                                            które zdjęcie jest główne. */}
                                            {photo.isMain && (
                                                <span className="main-photo-text">Zdjęcie główne 📸</span>
                                            )}
                                            {/* Usuwanie zdjęć
                                            tylko dla administratora. */}
                                            {isAdmin && (
                                                <button type="button" className="btn btn-sm btn-danger w-100"
                                                disabled={deletePhotoMutation.isPending} onClick={() => handleDeletePhoto(photo.id)}>
                                                Usuń
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>

        <div className="details-right-side">
            {/* dane samochodu*/}
            <div className="card mb-4">
                <div className="card-body">
                    <div className="details-title-box">
                        <h2 className="section-title">Dane samochodu</h2>
                    </div>
                    <dl className="row mb-0">
                        <dt className="col-sm-5">Marka</dt>
                        <dd className="col-sm-7">{car.brand}</dd>
                        <dt className="col-sm-5">Model</dt>
                        <dd className="col-sm-7">{car.model}</dd>
                        <dt className="col-sm-5">Liczba drzwi</dt>
                        <dd className="col-sm-7">{car.doorsNumber}</dd>
                        <dt className="col-sm-5">Pojemność bagażnika</dt>
                        <dd className="col-sm-7">{car.luggageCapacity} l</dd>
                        <dt className="col-sm-5">Pojemność silnika</dt>
                        <dd className="col-sm-7">{car.engineCapacity} cm</dd>
                        <dt className="col-sm-5">Rodzaj paliwa</dt>
                        <dd className="col-sm-7">
                            {/*{fuelTypeNames[car.fuelType] ?? "Nieznany"} */}
                            {car.fuelType}
                        </dd>
                        <dt className="col-sm-5">Data produkcji</dt>
                        <dd className="col-sm-7">{car.productionDate.substring(0, 10)}</dd>
                        <dt className="col-sm-5">Średnie spalanie</dt>
                        <dd className="col-sm-7">{car.averageFuelConsumption} l/100 km</dd>
                        <dt className="col-sm-5">Typ nadwozia</dt>
                        <dd className="col-sm-7">
                            {/*{fuelTypeNames[car.bodyType] ?? "Nieznany"} */}
                            {car.bodyType}
                        </dd>
                    </dl>
                </div>
            </div>

            {/* wyposażenie */}
            <div className="card mb-4">
                <div className="card-body">
                    <h2 className="section-title">Wyposażenie</h2>
                    {car.features.length === 0 ? (
                        <p className="mb-0">Brak przypisanego wyposażenia.</p>
                    ) : (
                        <div className="d-flex flex-wrap gap-2">
                            {car.features.map((feature) => (
                            <span className="feature-item" key={feature.id}>
                                {feature.name} 
                            </span>
                            ))}
                        </div>
                    )}
                </div>
            </div>
            {/* ==========================================
            UPLOAD NOWEGO ZDJĘCIA
            ========================================== */}
            <div className="photo-gallery" >
                <CarPhotoUpload carId={car.id} />
            </div>
            {/* ==========================================
            AKCJE
            ========================================== */}
            <div className="car-item-actions">
                <Link className="car-item-edit-btn" to={`/cars/${car.id}/edit`}>Edytuj</Link>
                <Link className="form-back-btn" to="/cars">Wróć do listy</Link>
            </div>
        </div>
    </section>
    );
}