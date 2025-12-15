import { Upload } from "lucide-react";
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import apiClient from "../api/apiClient";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../components/ui/alert-dialog";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Progress } from "../components/ui/progress";

const UploadPage: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [periodo, setPeriodo] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const navigate = useNavigate();

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.name.endsWith(".xlsx")) {
      setSelectedFile(file);
    } else {
      setSelectedFile(null);
      toast.error("Por favor, selecciona un archivo Excel (.xlsx)");
    }
  };

  const handlePeriodoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setPeriodo(event.target.value);
  };

  const handleConfirmUpload = () => {
    if (!selectedFile) {
      toast.error("Por favor, selecciona un archivo para subir");
      return;
    }
    if (!periodo) {
      toast.error("Por favor, selecciona un periodo válido");
      return;
    }
    setShowConfirmDialog(true);
  };

  const handleUpload = async () => {
    setShowConfirmDialog(false);
    setIsLoading(true);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append("file", selectedFile!);
    formData.append("periodo", periodo);

    try {
      const response = await apiClient.post("/cargas", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / (progressEvent.total ?? 1)
          );
          setUploadProgress(percentCompleted);
        },
      });

      toast.success(
        `Archivo subido exitosamente. ID de carga: ${response.data.idCarga}. Procesamiento en curso.`
      );

      setSelectedFile(null);
      setPeriodo("");

      setTimeout(() => {
        navigate("/history");
      }, 2000);
    } catch (err: any) {
      console.error("Error al subir el archivo:", err.response || err);

      // Manejar errores detallados del backend
      if (err.response?.data?.errors && Array.isArray(err.response.data.errors)) {
        const errorMessages = err.response.data.errors
          .map((error: any) => `${error.property}: ${error.error}`)
          .join("\n");
        toast.error(errorMessages, {
          duration: 5000,
        });
      } else {
        const errorMessage =
          err.response?.data?.message ||
          err.response?.data?.title ||
          "Error al subir el archivo";
        toast.error(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="flex justify-center items-center">
        <Card className="w-full max-w-lg">
          <CardHeader>
            <CardTitle className="flex items-center text-black">
              <Upload className="mr-2" /> Subir Archivo Excel
            </CardTitle>
            <CardDescription className="text-black">
              Selecciona un archivo .xlsx y el periodo para iniciar la carga
              masiva.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => e.preventDefault()}>
              <div className="grid w-full items-center gap-4">
                <div className="flex flex-col space-y-1.5">
                  <Label htmlFor="periodo" className="text-black">
                    Periodo (Mes/Año)
                  </Label>
                  <Input
                    id="periodo"
                    type="month"
                    value={periodo}
                    onChange={handlePeriodoChange}
                    disabled={isLoading}
                    className="text-black"
                    placeholder="YYYY-MM"
                  />
                  {periodo && (
                    <p className="text-sm text-black">
                      Periodo seleccionado: {periodo}
                    </p>
                  )}
                </div>
                <div className="flex flex-col space-y-1.5">
                  <Label htmlFor="file" className="text-black">
                    Archivo Excel
                  </Label>
                  <Input
                    id="file"
                    type="file"
                    accept=".xlsx"
                    onChange={handleFileChange}
                    disabled={isLoading}
                  />
                  {selectedFile && (
                    <p className="text-sm text-black">
                      Archivo seleccionado: {selectedFile.name}
                    </p>
                  )}
                </div>
                {isLoading && (
                  <Progress value={uploadProgress} className="w-full" />
                )}
              </div>
            </form>
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button
              onClick={handleConfirmUpload}
              disabled={!selectedFile || !periodo || isLoading}
              className="w-full !bg-black"
            >
              {isLoading ? "Subiendo..." : "Subir Archivo"}
            </Button>
          </CardFooter>
        </Card>
      </div>

      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Confirmar subida de archivo?</AlertDialogTitle>
            <AlertDialogDescription>
              Estás a punto de subir el archivo <strong>{selectedFile?.name}</strong> para el periodo <strong>{periodo}</strong>.
              <br /><br />
              Esta acción iniciará el procesamiento de la carga masiva.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleUpload} className="text-black">
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default UploadPage;
