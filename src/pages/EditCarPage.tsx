import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useEffect } from "react";
import { useNavigate, useParams } from "react-router";
import type { CarFormValues } from "../models/CarFormValues";
import { queryKeys } from "../queries/queryKeys";
import { Link } from "react-router"
import { updateCar, getFeatures, getCarsById } from "../services/carService";

export default function EditCarPage() {
    const { id } = useParams();
    const carId = id ?? "";
    const navigate = useNavigate();

    const queryClient = useQueryClient();

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<CarFormValues>({
        defaultValues: {
            brand: "",
            model: "",
            doorsNumber: 5,
            luggageCapacity: 0,
            engineCapacity: 0,
            fuelType: 0,
            productionDate: "",
            averageFuelConsumption: 0,
            bodyType: 0,
            featureIds: [],
        }
    });

    // pobranie samochodu
    const { data: car, isPending: isCarPending, isError: isCarError, error: carError} = useQuery({
        queryKey: queryKeys.car(carId),
        queryFn: ({ signal }) => getCarsById(carId, signal),
        enabled: Boolean(id)
    })

    // lista wyposażenia
    const { data: features = [], isPending: featuresPending, 
            isError: areFeaturesError, error: featuresError } = useQuery({
        queryKey: queryKeys.features,
        queryFn: ({ signal }) => getFeatures(signal)
    });

    useEffect(() => {
        if (!car) { 
            return; 
        }
        reset({
            brand: car.brand,
            model: car.model,
            doorsNumber: car.doorsNumber,
            luggageCapacity: car.luggageCapacity,
            engineCapacity: car.engineCapacity,
            fuelType: car.fuelType,
            productionDate: car.productionDate.substring(0, 10),
            averageFuelConsumption: car.averageFuelConsumption,
            bodyType: car.bodyType,
            featureIds: car.features.map((feature) => feature.id),
        });
    }, [car, reset]);

    const updateMutation = useMutation({
        mutationFn: (values: CarFormValues) => updateCar(carId, values),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: queryKeys.cars,
            });
            queryClient.invalidateQueries({
                queryKey: queryKeys.car(carId),
            });

            navigate(`/cars/${carId}`);
        }
    });

    function onSubmit(values: CarFormValues) {
        updateMutation.mutate(values);
    }

    if (!id) {
        return (
        <section className="main-section">
            <h1 className="page-title">Błąd</h1>
            <p className="alert alert-danger">Brak identyfikatora samochodu.</p>
            <Link className="form-submit-btn" to="/cars">Wróć do listy</Link>
        </section>
        );
    }

    if (isCarPending) {
        return (
            <section className="main-section">
                <p>Ładowanie samochodu...</p>
            </section>
        )
    }

    if (isCarError) {
        return (
        <section className="main-section">
            <h1 className="page-title">Błąd</h1>
            <p className="error-message">{carError.message}</p>
            <Link className="form-back-btn" to="/cars">Wróć do listy</Link>
        </section>
        );
    }

    if (!car) {
        return (
        <section className="main-section">
            <h1 className="page-title">Nie znaleziono samochodu</h1>
            <Link className="form-back-btn" to="/cars">Wróć do listy</Link>
        </section>
        );
    }

    return (
    <section className="main-section">
        <h2 className="page-title">Edytuj samochód</h2>
        {updateMutation.isError && (
            <p className="alert alert-danger">{updateMutation.error.message}</p>
        )}

        <form className="form" onSubmit={handleSubmit(onSubmit)}>
            {/* Marka */}
            <div className="form-group">
                <label className="form-label">Marka</label>
                <input className="form-input" 
                {...register("brand", {
                    required: "Marka jest wymagana",
                    minLength: { value: 2, message: "Marka musi mieć co najmniej 2 znaki"}
                    }
                )}
                />
                {errors.brand && (
                    <p className="text-danger">{errors.brand.message}</p>
                )}
            </div>

            {/* Model */}
            <div className="form-group">
                <label className="form-label">Model</label>
                <input className="form-input" 
                {...register("model", {
                    required: "Model jest wymagany"}
                )}
                />
                {errors.model && (
                    <p className="text-danger">{errors.model.message}</p>
                )}
            </div>

            {/* Liczba drzwi */}
            <div className="form-group">
                <label className="form-label">Liczba drzwi</label>
                <input className="form-input" type="number" 
                {...register("doorsNumber", {
                    valueAsNumber: true,
                    required: "Podaj liczbę drzwi",
                    min: { value: 2, message: "Minimum 2 drzwi"},
                    max: { value: 5, message: "Maksimum 5 drzwi"}
                    })}
                />
                {errors.doorsNumber && (
                    <p className="text-danger">{errors.doorsNumber.message}</p>
                )}
            </div>

            {/* Pojemność bagażnika */}
            <div className="form-group">
                <label className="form-label">Pojemność bagażnika [l]</label>
                <input className="form-input" type="number" 
                {...register("luggageCapacity", {
                    valueAsNumber: true,
                    required: "Podaj pojemność bagażnika",
                    min: { value: 0, message: "Wartość nie może być ujemna"}
                })}
                />
            </div>

            {/* Pojemność silnika */}
            <div className="form-group">
                <label className="form-label">Pojemność silnika [cm]</label>
                <input className="form-input" type="number" 
                {...register("engineCapacity", {
                    valueAsNumber: true,
                    required: "Podaj pojemność silnika",
                    min: { value: 1, message: "Wartość musi być dodatnia"}
                })}
                />
            </div>

            {/* Paliwo */}
            <div className="form-group">
                <label className="form-label">Rodzaj paliwa</label>
                <select className="form-select" 
                {...register("fuelType", { valueAsNumber: true})}>
                    <option value="0">Petrol</option>
                    <option value="1">Diesel</option>
                    <option value="2">Hybrid</option>
                    <option value="3">Electric</option>
                    <option value="4">LPG</option>
                </select>
            </div>

            {/* Data produkcji */}
            <div className="form-group">
                <label className="form-label">Data produkcji</label>
                <input className="form-input" type="date" 
                {...register("productionDate", {
                    required: "Podaj datę produkcji"
                })}/>
            </div>

            {/* Spalanie */}
            <div className="form-group">
                <label className="form-label">Średnie spalanie [l/100 km]</label>
                <input className="form-input" type="number" step="0.1"
                {...register("averageFuelConsumption", {
                    valueAsNumber: true,
                    required: "Podaj średnie spalanie",
                    min: { value: 0.1, message: "Wartość musi być dodatnia"}
                })}/>
            </div>

            {/* Nadwozie */}
            <div className="form-group">
                <label className="form-label">Typ nadwozia</label>
                <select className="form-select" {...register("bodyType", { valueAsNumber: true})}>
                    <option value="0">Hatchback</option>
                    <option value="1">Sedan</option>
                    <option value="2">Kombi</option>
                    <option value="3">SUV</option>
                    <option value="4">Roadster</option>
                </select>
            </div>

            {/* Wyposażenie */}
            <div className="form-group">
                <label className="form-label">Wyposażenie</label>
                {featuresPending ? (
                    <p>Ładowanie wyposażenia...</p>
                ) : (
                    <div className="row">
                        {features.map((feature) => (
                            <div className="col-md-6" key={feature.id}>
                                <label className="form-check">
                                <input className="form-check-input" type="checkbox" value={feature.id}
                                {...register("featureIds")}/>
                                <span className="form-check-label">{feature.name}</span>
                                </label>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Submit */}
            <button className="form-submit-btn" type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? "Zapisywanie..." : "Zaktualizuj samochód"}
            </button>
        </form>
        <br/>
        <Link className="form-back-btn" to={`/cars`}>Powrót do listy</Link>
    </section>
    );
}