import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { UserService } from '../services/user.service';
import { SpinnerService } from '../services/spinner.service';
import { NgToastService } from 'ng-angular-popup';
import { MatDialog } from '@angular/material/dialog';
import { ForgotPasswordDialogComponent } from './forgot-password-dialog/forgot-password-dialog.component';
import { GlobalConstants } from '../shared/globalsConstants';
import { AuthService } from '../services/auth.service'; 
@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent implements OnInit {
  loginForm!: FormGroup;
  hide = true;
  responseMessage: any;
  showPassword: boolean = false;

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private userService: UserService,
    private spinnerService: SpinnerService,
    private toast: NgToastService,
    private dialog: MatDialog,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loginForm = this.formBuilder.group({
      email: [
        null,
        [Validators.required, Validators.pattern(GlobalConstants.email)],
      ],
      password: [null, [Validators.required]],
    });
  }

  // ✅ Método para abrir diálogo de recuperar contraseña
  forgotPassword(): void {
    const dialogRef = this.dialog.open(ForgotPasswordDialogComponent, {
      width: '400px',
      disableClose: true,
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.toast.success({
          detail:
            'Se ha enviado un correo con las instrucciones para restablecer tu contraseña.',
          summary: 'Correo enviado',
          duration: 5000,
        });
      }
    });
  }

  openSpinner(): void {
    this.spinnerService.open();
    setTimeout(() => {
      this.spinnerService.hide();
    }, 1000);
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  handleSubmit(): void {
    if (this.loginForm.valid) {
      this.spinnerService.open();

      const formData = this.loginForm.value;
      const data = {
        email: formData.email,
        password: formData.password,
      };

      console.log('Datos de login enviados:', data);

      this.userService.login(data).subscribe(
        (response: any) => {
          console.log('Respuesta del servidor:', response);
          this.spinnerService.hide();

          if (response && response.token) {
            // ✅ Guardar en localStorage
            localStorage.setItem('token', response.token); // Para compatibilidad
            localStorage.setItem('authToken', response.token);
            localStorage.setItem('userRole', response.rolUsuario);
            localStorage.setItem('rolUsuario', response.rolUsuario);
            localStorage.setItem('userName', response.nombreUsuario);
            localStorage.setItem('nombreUsuario', response.nombreUsuario);
            localStorage.setItem('userId', response.idUsuario.toString());
            localStorage.setItem('idUsuario', response.idUsuario.toString());

            // ✅ Actualizar AuthService (si tiene métodos para setear)
            this.authService.setRolUsuario(response.rolUsuario);
            this.authService.setNombreUsuario(response.nombreUsuario);
            this.authService.setIdUsuario(response.idUsuario);

            console.log('Datos guardados en localStorage:');
            console.log('userRole:', localStorage.getItem('userRole'));
            console.log('authToken:', localStorage.getItem('authToken'));

            this.toast.success({
              detail: `Bienvenido ${response.nombreUsuario}`,
              summary: 'Inicio de sesión exitoso',
              duration: 3000,
            });

            // ✅ Redirigir según el rol
            if (response.rolUsuario === 'admin') {
              this.router.navigate(['/panel_admin/dashboard']);
            } else {
              this.router.navigate(['/home/inicio']);
            }
          } else {
            this.toast.error({
              detail: 'Error en la respuesta del servidor',
              summary: 'Error',
              duration: 5000,
            });
          }
        },
        (error) => {
          console.error('Error en login:', error);
          this.spinnerService.hide();

          let mensajeError = 'Error al iniciar sesión';
          if (error.error && typeof error.error === 'string') {
            try {
              const parsed = JSON.parse(error.error);
              mensajeError = parsed.message || mensajeError;
            } catch (e) {
              mensajeError = error.error;
            }
          } else if (error.error && error.error.message) {
            mensajeError = error.error.message;
          }

          this.toast.error({
            detail: mensajeError,
            summary: 'Error',
            duration: 5000,
          });
        },
      );
    }
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.handleSubmit();
      this.openSpinner();
    }
  }
}
