import { format } from "date-fns";
import { CheckCircle, Terminal, Upload } from "lucide-react";
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import apiClient from "../api/apiClient";
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { DatePicker } from "../components/ui/date-picker";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Progress } from "../components/ui/progress";

const UploadPage: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [periodoDate, setPeriodoDate] = useState<Date>();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const navigate = useNavigate();

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.name.endsWith(".xlsx")) {
      setSelectedFile(file);
      setError("");
    } else {
      setSelectedFile(null);
      setError("Por favor, selecciona un archivo Excel (.xlsx).");
    }
  };

  const handleUpload = async () => {
    console.log("dadsadasasd");

    if (!selectedFile) {
      setError("Por favor, selecciona un archivo para subir.");
      return;
    }
    console.log("11111111");
    if (!periodoDate) {
      setError("Por favor, selecciona un periodo válido.");
      return;
    }

    setIsLoading(true);
    setMessage("");
    setError("");
    setUploadProgress(0);

    // Formatear la fecha como YYYY-MM
    const periodoFormatted = format(periodoDate, "yyyy-MM");
    console.log("2222222222");
    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("periodo", periodoFormatted);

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
      setMessage(
        `Archivo subido exitosamente. ID de carga: ${response.data.idCarga}. Procesamiento en curso.`
      );
      setSelectedFile(null);
      setPeriodoDate(undefined);
      setTimeout(() => {
        navigate("/history");
      }, 3000);
    } catch (err: any) {
      console.error("Error al subir el archivo:", err.response || err);
      setError(
        err.response?.data?.message ||
          err.response?.data?.title ||
          "Error al subir el archivo."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex justify-center items-center">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Upload className="mr-2" /> Subir Archivo Excel
          </CardTitle>
          <CardDescription>
            Selecciona un archivo .xlsx y el periodo para iniciar la carga
            masiva.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => e.preventDefault()}>
            <div className="grid w-full items-center gap-4">
              <div className="flex flex-col space-y-1.5">
                <Label htmlFor="periodo" className="text-sm text-white">
                  Periodo
                </Label>
                <DatePicker
                  date={periodoDate}
                  onDateChange={setPeriodoDate}
                  placeholder="Selecciona el periodo"
                  disabled={isLoading}
                  className="text-white"
                />
                {periodoDate && (
                  <p className="text-sm text-white">
                    Periodo seleccionado: {format(periodoDate, "yyyy-MM")}
                  </p>
                )}
              </div>
              <div className="flex flex-col space-y-1.5">
                <Label htmlFor="file">Archivo Excel</Label>
                <Input
                  id="file"
                  type="file"
                  accept=".xlsx"
                  onChange={handleFileChange}
                  disabled={isLoading}
                />
              </div>
              {isLoading && (
                <Progress value={uploadProgress} className="w-full" />
              )}
            </div>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
          {error && (
            <Alert variant="destructive" className="w-full">
              <Terminal className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {message && (
            <Alert variant="default" className="w-full bg-green-100">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertTitle className="text-green-800">Éxito</AlertTitle>
              <AlertDescription className="text-green-700">
                {message}
              </AlertDescription>
            </Alert>
          )}
          <Button
            onClick={handleUpload}
            disabled={!selectedFile || !periodoDate || isLoading}
            className="w-full"
          >
            {isLoading ? "Subiendo..." : "Subir Archivo"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
};

export default UploadPage;
