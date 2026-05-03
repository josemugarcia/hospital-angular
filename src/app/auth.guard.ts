import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router } from '@angular/router';
import { AuthService } from './services/auth.service';

@Injectable({
  providedIn: 'root',
})
export class AuthGuard implements CanActivate {
  constructor(private authService: AuthService, private router: Router) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): boolean {
    const isAuthenticated = this.authService.isAuthenticated();
const userRole = this.authService.getUserRoleSync(); // ✅ Método que acabamos de crear
    const currentUrl = state.url;

    console.log('isAuthenticated:', isAuthenticated);
    console.log('userRole:', userRole);
    console.log('Attempting to access route:', currentUrl);

    // ===== NUEVA LÓGICA: Redirigir si está autenticado y quiere ir a login o registro =====
    const publicRoutes = ['/login', '/registro_usuario'];
    
    if (isAuthenticated && publicRoutes.includes(currentUrl)) {
      console.log('Usuario ya autenticado, redirigiendo según rol');
      
      // Redirigir según el rol
      if (userRole === 'admin') {
        this.router.navigate(['/panel_admin/dashboard']);
      } else {
        this.router.navigate(['/home/inicio']);
      }
      return false;
    }

    // Si no está autenticado, permitir acceso solo a login y registro
    if (!isAuthenticated) {
      if (currentUrl === '/login' || currentUrl === '/registro_usuario') {
        return true;
      }
      // Redirigir a login para cualquier otra ruta
      this.router.navigate(['/login']);
      return false;
    }

    // ===== A partir de aquí, el usuario está autenticado =====
    
    // Verificar roles según la ruta
    const requiredRoles = route.data['roles'] as Array<string>;
    
    // Si la ruta no requiere roles específicos, permitir acceso
    if (!requiredRoles) {
      return true;
    }
    
    // Verificar si el usuario tiene el rol requerido
    if (!requiredRoles.includes(userRole)) {
      console.log(`Rol ${userRole} no autorizado para ${currentUrl}`);
      
      // Redirigir según el rol del usuario
      if (userRole === 'admin') {
        this.router.navigate(['/panel_admin/dashboard']);
      } else {
        this.router.navigate(['/home/inicio']);
      }
      return false;
    }
    
    // Lógica específica para admin (evitar reservar_cita)
    if (userRole === 'admin' && currentUrl === '/home/reservar_cita') {
      this.router.navigate(['/panel_admin/dashboard']);
      return false;
    }

    return true;
  }
}