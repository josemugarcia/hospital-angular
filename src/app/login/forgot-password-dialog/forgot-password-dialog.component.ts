import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatDialogRef } from '@angular/material/dialog';
import { UserService } from '../../services/user.service';
import { NgToastService } from 'ng-angular-popup';

@Component({
  selector: 'app-forgot-password-dialog',
  templateUrl: './forgot-password-dialog.component.html',
  styleUrls: ['./forgot-password-dialog.component.css']
})
export class ForgotPasswordDialogComponent {
  forgotForm: FormGroup;
  isLoading: boolean = false;

  constructor(
    private dialogRef: MatDialogRef<ForgotPasswordDialogComponent>,
    private formBuilder: FormBuilder,
    private userService: UserService,
    private toast: NgToastService
  ) {
    this.forgotForm = this.formBuilder.group({
      email: [null, [Validators.required, Validators.email]]
    });
  }

  onSubmit(): void {
    if (this.forgotForm.invalid) {
      this.forgotForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    const email = this.forgotForm.get('email')?.value;

    this.userService.forgotPassword(email).subscribe({
      next: (response: any) => {
        this.isLoading = false;
        this.dialogRef.close(true);
        this.toast.success({
          detail: response.message || 'Revisa tu correo para restablecer tu contraseña.',
          summary: 'Éxito',
          duration: 5000
        });
      },
      error: (error: any) => {
        this.isLoading = false;
        this.toast.error({
          detail: error.error?.message || 'Error al enviar el correo. Inténtalo de nuevo.',
          summary: 'Error',
          duration: 5000
        });
      }
    });
  }

  onCancel(): void {
    this.dialogRef.close(false);
  }
}