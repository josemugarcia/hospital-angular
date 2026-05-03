import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { CitaService } from '../../services/cita.service';
import { AuthService } from '../../services/auth.service';
import { NgToastService } from 'ng-angular-popup';
import { ConfirmDialogComponent } from './confirm-dialog/confirm-dialog.component';
import { Router } from '@angular/router';

@Component({
  selector: 'app-citas-usuario',
  templateUrl: './citas-usuario.component.html',
  styleUrls: ['./citas-usuario.component.css'],
})
export class CitasUsuarioComponent implements OnInit {
  usuario_id: number = 0;
  citas: any[] = [];
  isLoggedIn: boolean = false; // 👈 AÑADE ESTA VARIABLE

  constructor(
    private citaService: CitaService,
    private authService: AuthService,
    private toast: NgToastService,
    public dialog: MatDialog,
    private router: Router, // 👈 INYECTA EL ROUTER
  ) {}

  ngOnInit(): void {
    this.checkAuthAndLoadCitas();
  }

  checkAuthAndLoadCitas(): void {
    this.isLoggedIn = this.authService.isAuthenticated();

    if (!this.isLoggedIn) {
      // No está logueado, no cargar citas
      this.citas = [];
      return;
    }

    this.usuario_id = this.authService.getIdUsuario() || 0;
    if (this.usuario_id !== 0) {
      this.loadCitas();
    }
  }

  loadCitas(): void {
    this.citaService.getCitasByUsuario(this.usuario_id).subscribe(
      (data) => {
        this.citas = data;
        console.log(this.citas);
      },
      (error) => {
        console.error('Error al obtener citas:', error);
        if (error.status === 401) {
          // Token expirado o inválido
          this.isLoggedIn = false;
          this.toast.error({
            detail: 'Sesión expirada',
            summary: 'Por favor, inicia sesión nuevamente.',
            duration: 5000,
          });
        }
      },
    );
  }

  cancelarCita(idCita: number): void {
    if (!this.isLoggedIn) {
      this.toast.warning({
        detail: 'Sesión requerida',
        summary: 'Debes iniciar sesión para cancelar citas.',
        duration: 5000,
      });
      return;
    }

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '500px',
      data: {
        title: 'Confirmar Cancelación',
        message: '¿Estás seguro de que deseas cancelar esta cita?',
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.citaService.delete(idCita).subscribe(
          (response) => {
            this.toast.success({
              detail: 'Cita Cancelada',
              summary: 'La cita ha sido cancelada con éxito.',
              duration: 5000,
            });
            this.loadCitas();
          },
          (error) => {
            this.toast.error({
              detail: 'Error',
              summary: 'Error al cancelar la cita.',
              duration: 5000,
            });
            console.error('Error al cancelar la cita:', error);
          },
        );
      }
    });
  }

  // 👈 MÉTODO PARA REDIRIGIR AL LOGIN
  goToLogin(): void {
    this.router.navigate(['/login']);
  }
}
