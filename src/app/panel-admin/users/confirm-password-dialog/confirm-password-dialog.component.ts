import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { UserService } from '../../../services/user.service';
import { NgToastService } from 'ng-angular-popup';

@Component({
  selector: 'app-confirm-password-dialog',
  templateUrl: './confirm-password-dialog.component.html',
  styleUrls: ['./confirm-password-dialog.component.css']
})
export class ConfirmPasswordDialogComponent {
  password: string = '';
  isLoading: boolean = false;
  showError: boolean = false;

  constructor(
    public dialogRef: MatDialogRef<ConfirmPasswordDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private userService: UserService,
    private toast: NgToastService
  ) {}

  onConfirm(): void {
    if (!this.password) {
      this.showError = true;
      return;
    }

    this.isLoading = true;
    
    // ✅ Usar el email del admin directamente
    const adminEmail = 'admin@gmail.com';
    
    this.userService.login({ email: adminEmail, password: this.password }).subscribe({
      next: (response: any) => {
        this.isLoading = false;
        if (response && response.token) {
          this.dialogRef.close(true);
        } else {
          this.showError = true;
          this.toast.error({ detail: 'Contraseña incorrecta', summary: 'Error', duration: 3000 });
        }
      },
      error: (error: any) => {
        this.isLoading = false;
        this.showError = true;
        this.toast.error({ detail: 'Contraseña incorrecta', summary: 'Error', duration: 3000 });
      }
    });
  }

  onCancel(): void {
    this.dialogRef.close(false);
  }
}