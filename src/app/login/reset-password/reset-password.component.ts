import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { NgToastService } from 'ng-angular-popup';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'app-reset-password',
  templateUrl: './reset-password.component.html',
  styleUrls: ['./reset-password.component.css']
})
export class ResetPasswordComponent implements OnInit {
  resetForm: FormGroup;
  token: string = '';
  isLoading: boolean = false;
  showPassword: boolean = false;
  tokenValido: boolean = true;

  constructor(
    private formBuilder: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private userService: UserService,
    private toast: NgToastService
  ) {
    this.resetForm = this.formBuilder.group({
      password: [null, [Validators.required, Validators.minLength(6)]],
      confirmPassword: [null, [Validators.required]]
    }, { validators: this.passwordMatchValidator });
  }

  ngOnInit(): void {
    this.token = this.route.snapshot.paramMap.get('token') || '';
    console.log('Token recibido:', this.token);
    
    if (!this.token) {
      this.tokenValido = false;
      this.toast.error({
        detail: 'Enlace inválido. Solicita un nuevo restablecimiento.',
        summary: 'Error',
        duration: 5000
      });
    }
  }

  passwordMatchValidator(group: FormGroup) {
    const password = group.get('password')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;
    if (password !== confirmPassword) {
      group.get('confirmPassword')?.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    }
    return null;
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  onSubmit(): void {
    if (this.resetForm.invalid) {
      this.resetForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    const newPassword = this.resetForm.get('password')?.value;

    this.userService.resetPassword(this.token, newPassword).subscribe({
      next: (response: any) => {
        this.isLoading = false;
        this.toast.success({
          detail: response.message || 'Contraseña actualizada correctamente',
          summary: 'Éxito',
          duration: 5000
        });
        setTimeout(() => {
          this.router.navigate(['/login']);
        }, 2000);
      },
      error: (error: any) => {
        this.isLoading = false;
        let mensaje = error.error?.message || 'Error al restablecer la contraseña';
        this.toast.error({
          detail: mensaje,
          summary: 'Error',
          duration: 5000
        });
      }
    });
  }
}