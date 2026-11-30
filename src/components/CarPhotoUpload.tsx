import { useState, type ChangeEvent, type SyntheticEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { uploadCarPhoto } from "../services/carService";
import { queryKeys } from "../queries/queryKeys";

interface Props {
    carId: string;
}

export default function CarPhotoUpload({ carId }: Props) {
    const queryClient = useQueryClient();
    const [file, setFile] = useState<File | null>(null);
    const uploadMutation = useMutation({
    
        mutationFn: (selectedFile: File) => uploadCarPhoto(carId, selectedFile),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: queryKeys.car(carId),
            });
            setFile(null);
        },
    });
    
    function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
        const selectedFile = event.target.files?.[0] ?? null;
        setFile(selectedFile);
    }
    
    function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!file) {
            return;
        }
        uploadMutation.mutate(file);
    }
    
    return (
        <section>
            <h2 className="section-title">Dodaj zdjęcie</h2>
            <form className="upload-form" onSubmit={handleSubmit}>
                <input className="form-group" type="file" accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}/>
                <button className="form-submit-btn" disabled={!file || uploadMutation.isPending}>
                    {uploadMutation.isPending ? "Wysyłanie..." : "Wyślij zdjęcie"}
                </button>
                {uploadMutation.isError && (
                    <p className="error-message">Nie udało się wysłać zdjęcia.</p>
                )}
            </form>
        </section>
    );
}