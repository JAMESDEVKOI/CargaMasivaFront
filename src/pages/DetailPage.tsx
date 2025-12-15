import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import apiClient from "../api/apiClient";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert";
import {
  Table,
  TableBody,
  TableCell,
  TableRow,
} from "../components/ui/table";
import { Button } from "../components/ui/button";
import { ArrowLeft, FileText, Terminal } from "lucide-react";

interface LoadDetail {
  id: number;
  nombreArchivo: string;
  usuario: string;
  periodo?: string;
  fechaRegistro: string;
  estado: string;
  fechaInicioProceso?: string;
  fechaFinProceso?: string;
  mensajeError?: string;
  totalRegistros?: number;
  registrosProcesados?: number;
  registrosExitosos?: number;
  registrosFallidos?: number;
}

const DetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [loadDetail, setLoadDetail] = useState<LoadDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const fetchLoadDetail = async () => {
      try {
        const response = await apiClient.get(`/cargas/${id}`);
        setLoadDetail(response.data);
      } catch (err: any) {
        console.error("Error fetching load detail:", err);
        setError(
          err.response?.data?.message ||
            "Error al cargar los detalles de la carga."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchLoadDetail();
  }, [id]);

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
        <p>Cargando detalles de la carga {id}...</p>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <Terminal className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  if (!loadDetail) {
    return <p>Detalle de carga no encontrado.</p>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center text-black">
          <FileText className="mr-2" />
          Detalles de Carga (ID: {loadDetail.id})
        </CardTitle>
        <CardDescription className="text-black">{loadDetail.nombreArchivo}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4 text-black">
          <div>
            <strong>Usuario:</strong> {loadDetail.usuario}
          </div>
          <div>
            <strong>Periodo:</strong> {loadDetail.periodo || "N/A"}
          </div>
          <div>
            <strong>Fecha de Registro:</strong>{" "}
            {new Date(loadDetail.fechaRegistro).toLocaleString()}
          </div>
          <div>
            <strong>Estado:</strong>{" "}
            <Badge variant={getStatusVariant(loadDetail.estado)}>
              {loadDetail.estado}
            </Badge>
          </div>
          {loadDetail.fechaInicioProceso && (
            <div>
              <strong>Fecha Inicio Proceso:</strong>{" "}
              {new Date(loadDetail.fechaInicioProceso).toLocaleString()}
            </div>
          )}
          {loadDetail.fechaFinProceso && (
            <div>
              <strong>Fecha de Finalización:</strong>{" "}
              {new Date(loadDetail.fechaFinProceso).toLocaleString()}
            </div>
          )}
        </div>

        {loadDetail.mensajeError && (
          <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{loadDetail.mensajeError}</AlertDescription>
          </Alert>
        )}

        {(loadDetail.totalRegistros ?? 0) > 0 ||
        (loadDetail.registrosProcesados ?? 0) > 0 ? (
          <div>
            <h3 className="text-lg font-semibold mb-2 text-black">
              Resumen del Procesamiento
            </h3>
            <Table>
              <TableBody>
                <TableRow>
                  <TableCell className="font-medium">
                    Registros Totales
                  </TableCell>
                  <TableCell>{loadDetail.totalRegistros || 0}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">
                    Registros Procesados
                  </TableCell>
                  <TableCell>{loadDetail.registrosProcesados || 0}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium text-green-600">
                    Registros Exitosos
                  </TableCell>
                  <TableCell>{loadDetail.registrosExitosos || 0}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium text-red-600">
                    Registros Fallidos
                  </TableCell>
                  <TableCell>{loadDetail.registrosFallidos || 0}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        ) : null}
      </CardContent>
      <CardFooter>
        <Button variant="outline" onClick={() => navigate("/history")}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Historial
        </Button>
      </CardFooter>
    </Card>
  );
};

export default DetailPage;