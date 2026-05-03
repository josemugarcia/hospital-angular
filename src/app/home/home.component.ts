import { Component, OnInit } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { SpinnerService } from '../services/spinner.service'; 
import { AuthService } from '../services/auth.service'; 

declare var initializeDropdownMenu: any;

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent implements OnInit {
  nombreUsuario: string = '';
  isLoggedIn: boolean = false;  // 👈 AÑADE ESTA LÍNEA
  
  constructor(private router: Router, private spinnerService: SpinnerService, private authService: AuthService) { }

  ngOnInit(): void {
    initializeDropdownMenu();

    this.authService.getNombreUsuario().subscribe(nombreUsuario => {
      this.nombreUsuario = nombreUsuario;
      this.isLoggedIn = !!nombreUsuario && this.authService.isAuthenticated(); // 👈 AÑADE ESTA LÍNEA
    });

    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        this.openSpinner();
        // 👈 AÑADE ESTAS LÍNEAS para actualizar el estado después de cada navegación
        this.isLoggedIn = this.authService.isAuthenticated();
        if (!this.isLoggedIn) {
          this.nombreUsuario = '';
        }
      });
  }

 logout() {
  this.spinnerService.open();
  
  // Limpiar todo el localStorage de forma más contundente
  localStorage.clear(); // Esto limpia TODO, no solo los items específicos
  
  // También limpiar sessionStorage por si acaso
  sessionStorage.clear();
  
  // Verificar que se eliminó (para depuración)
  console.log('Token after logout:', localStorage.getItem('token'));
  console.log('All localStorage:', localStorage);
  
  // Redirigir al inicio
  this.router.navigate(['/home/inicio']).then(() => {
    setTimeout(() => {
      this.spinnerService.hide();
      // Forzar actualización del estado
      this.isLoggedIn = false;
      this.nombreUsuario = '';
    }, 200);
  });
}

  checkToken() {
    const token = localStorage.getItem('token');
    if (token) {
      console.log('Token is still present:', token);
    } else {
      console.log('Token has been removed');
    }
  }

  openSpinner() {
    this.spinnerService.open();
    setTimeout(() => {
      this.spinnerService.hide();
    }, 1000);
  }
}