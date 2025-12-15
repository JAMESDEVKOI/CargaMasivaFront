import { FileText, History, LogOut, User } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { useAuth } from "../hooks/useAuth";

const Navbar: React.FC = () => {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  // No mostrar navbar en páginas de autenticación
  if (location.pathname === "/login" || location.pathname === "/register") {
    return null;
  }

  // No mostrar navbar si no está autenticado
  if (!isAuthenticated) {
    return null;
  }

  return (
    <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          {/* Logo y navegación */}
          <div className="flex items-center space-x-6">
            <Link to="/" className="flex items-center space-x-2">
              <FileText className="h-6 w-6 text-primary" />
              <span className="font-bold text-lg">Carga Masiva</span>
            </Link>

            <div className="hidden md:flex items-center space-x-1">
              <Link to="/history">
                <Button
                  variant={
                    location.pathname === "/history" ? "secondary" : "ghost"
                  }
                  size="sm"
                  className="gap-2 text-white"
                >
                  <History className="h-4 w-4" />
                  Historial
                </Button>
              </Link>
            </div>
          </div>

          {/* Usuario y logout */}
          <div className="flex items-center space-x-4">
            {user && (
              <div className="hidden md:flex items-center space-x-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <div className="flex flex-col items-end">
                  <span className="text-sm font-medium">{user.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {user.email}
                  </span>
                </div>
              </div>
            )}
            <Badge variant="outline" className="hidden md:inline-flex">
              Conectado
            </Badge>
            <Button
              onClick={handleLogout}
              variant="ghost"
              size="sm"
              className="gap-2"
            >
              <LogOut className="h-4 w-4" color="white" />
              <span className="hidden sm:inline text-white">Cerrar Sesión</span>
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
