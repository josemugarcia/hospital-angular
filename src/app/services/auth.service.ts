import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private nombreUsuarioSubject: BehaviorSubject<string>;
  private rolUsuarioSubject: BehaviorSubject<string>;
  private idUsuarioSubject: BehaviorSubject<number | null>;

  constructor(private router: Router) {
    const nombreUsuario = localStorage.getItem('userName') || '';
    const rolUsuario = localStorage.getItem('userRole') || '';
    const token = localStorage.getItem('authToken');
    let idUsuario: number | null = null;

    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        idUsuario = payload.idUsuario || null;
      } catch (error) {
        console.error('Error decoding token', error);
      }
    }

    this.nombreUsuarioSubject = new BehaviorSubject<string>(nombreUsuario);
    this.rolUsuarioSubject = new BehaviorSubject<string>(rolUsuario);
    this.idUsuarioSubject = new BehaviorSubject<number | null>(idUsuario);
  }

  setNombreUsuario(nombreUsuario: string): void {
    localStorage.setItem('userName', nombreUsuario);
    this.nombreUsuarioSubject.next(nombreUsuario);
  }

  getNombreUsuario(): Observable<string> {
    return this.nombreUsuarioSubject.asObservable();
  }

  setRolUsuario(rolUsuario: string): void {
    localStorage.setItem('userRole', rolUsuario);
    this.rolUsuarioSubject.next(rolUsuario);
  }

  getRolUsuario(): Observable<string> {
    return this.rolUsuarioSubject.asObservable();
  }

  // ✅ NUEVO MÉTODO para AuthGuard
  getUserRoleSync(): string {
    return localStorage.getItem('userRole') || '';
  }

  // ✅ NUEVO MÉTODO para obtener nombre de usuario síncrono
  getUserNameSync(): string {
    return localStorage.getItem('userName') || '';
  }

  setIdUsuario(userId: number): void {
    localStorage.setItem('userId', userId.toString());
    this.idUsuarioSubject.next(userId);
  }

  getIdUsuario(): number | null {
    const userId = localStorage.getItem('userId');
    return userId ? parseInt(userId) : null;
  }

  isAuthenticated(): boolean {
    const token = localStorage.getItem('authToken');
    return !!token;
  }

  logout(): void {
    localStorage.removeItem('authToken');
    localStorage.removeItem('userRole');
    localStorage.removeItem('userName');
    localStorage.removeItem('userId');
    
    this.nombreUsuarioSubject.next('');
    this.rolUsuarioSubject.next('');
    this.idUsuarioSubject.next(null);
    
    this.router.navigate(['/login']);
  }
}