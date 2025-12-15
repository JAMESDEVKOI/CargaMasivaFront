import React, { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import apiClient from "../api/apiClient";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import { Badge } from "../components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert";
import { Terminal, List } from "lucide-react";

const BASE_POLLING_INTERVAL = 15000; // 15 segundos (aumentado de 5)
const MAX_POLLING_INTERVAL = 60000; // 60 segundos máximo
const BACKOFF_MULTIPLIER = 2; // Multiplicador para backoff exponencial

interface Load {
  id: number;
  nombreArchivo: string;
  usuario: string;
  fechaRegistro: string;
  estado: string;
  fechaFin: string | null;
}

const HistoryPage: React.FC = () => {
  const [loads, setLoads] = useState<Load[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const pollingIntervalRef = useRef<number>(BASE_POLLING_INTERVAL);
  const retryCountRef = useRef<number>(0);

  // Función para verificar si hay cargas activas que requieren polling
  const hasActiveLoads = useCallback((loadsList: Load[]) => {
    return loadsList.some(
      (load) => load.estado === "Pendiente" || load.estado === "Procesando"
    );
  }, []);

  const fetchLoads = useCallback(async () => {
    try {
      const response = await apiClient.get("/cargas");
      setLoads(response.data);
      setError("");

      // Resetear intervalo y contador de reintentos en caso de éxito
      pollingIntervalRef.current = BASE_POLLING_INTERVAL;
      retryCountRef.current = 0;
    } catch (err: any) {
      console.error("Error fetching loads history:", err);

      // Manejo específico para error 429 (Too Many Requests)
      if (err.response?.status === 429) {
        retryCountRef.current += 1;
        const newInterval = Math.min(
          BASE_POLLING_INTERVAL * Math.pow(BACKOFF_MULTIPLIER, retryCountRef.current),
          MAX_POLLING_INTERVAL
        );
        pollingIntervalRef.current = newInterval;

        setError(
          `Demasiadas peticiones. Reintentando en ${newInterval / 1000} segundos...`
        );
      } else {
        setError(err.response?.data?.message || "Error al cargar el historial.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Cargar datos inicialmente
    fetchLoads();
  }, [fetchLoads]);

  // Efecto para polling inteligente
  useEffect(() => {
    // Solo configurar polling si hay cargas activas
    if (!hasActiveLoads(loads) || loading) {
      return;
    }

    const intervalId = setInterval(() => {
      fetchLoads();
    }, pollingIntervalRef.current);

    return () => clearInterval(intervalId);
  }, [loads, fetchLoads, hasActiveLoads, loading]);

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "Completado":
        return "default";
      case "Error":
        return "destructive";
      case "Pendiente":
        return "secondary";
      default:
        return "outline";
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <p>Cargando historial...</p>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-black">
          <div className="flex items-center">
            <List className="mr-2" /> Historial de Cargas Masivas
          </div>
          {hasActiveLoads(loads) && (
            <Badge variant="outline" className="ml-2">
              Actualizando cada {pollingIntervalRef.current / 1000}s
            </Badge>
          )}
        </CardTitle>
        <CardDescription className="text-black">
          Aquí puedes ver el historial de todos los archivos procesados.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert variant="destructive" className="mb-4">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {loads.length === 0 ? (
          <p>No hay cargas registradas aún.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Archivo</TableHead>
                <TableHead>Usuario</TableHead>
                <TableHead>Fecha Registro</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Fecha Fin</TableHead>
                <TableHead>Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loads.map((load: Load) => (
                <TableRow key={load.id}>
                  <TableCell>{load.id}</TableCell>
                  <TableCell className="font-medium">
                    {load.nombreArchivo}
                  </TableCell>
                  <TableCell>{load.usuario}</TableCell>
                  <TableCell>
                    {new Date(load.fechaRegistro).toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStatusVariant(load.estado)}>
                      {load.estado}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {load.fechaFin
                      ? new Date(load.fechaFin).toLocaleString()
                      : "N/A"}
                  </TableCell>
                  <TableCell>
                    <Link
                      to={`/detail/${load.id}`}
                      className="text-blue-500 hover:underline"
                    >
                      Ver Detalle
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};

export default HistoryPage;