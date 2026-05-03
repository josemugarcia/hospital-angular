import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { UserService } from '../services/user.service';
import { Router } from '@angular/router';
import { GlobalConstants } from '../shared/globalsConstants';
import { SpinnerService } from '../services/spinner.service';
import { NgToastService } from 'ng-angular-popup';

@Component({
  selector: 'app-registro-usuario',
  templateUrl: './registro-usuario.component.html',
  styleUrls: ['./registro-usuario.component.css']
})
export class RegistroUsuarioComponent implements OnInit {

  password = true;
  confirmPassword = true;
  signupForm!: FormGroup;
  responseMessage: any;
  showPassword: boolean = false;
  showConfirmPassword: boolean = false;
  
  // ✅ Fechas para validación
  fechaMaximaNacimiento: Date;
  fechaMinimaNacimiento: Date;

  constructor(
    private formBuilder: FormBuilder, 
    private router: Router, 
    private userService: UserService, 
    private spinnerService: SpinnerService, 
    private toast: NgToastService
  ) {
    // ✅ Calcular fechas (edad entre 0 y 120 años)
    const hoy = new Date();
    this.fechaMaximaNacimiento = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    this.fechaMinimaNacimiento = new Date(hoy.getFullYear() - 120, hoy.getMonth(), hoy.getDate());
  }

  ngOnInit(): void {
    console.log('🟢 RegistroUsuarioComponent - ngOnInit iniciado');
    this.signupForm = this.formBuilder.group({
      nombreCompleto: [null, [Validators.required]],  // ✅ NUEVO
      nombre: [null, [Validators.required, Validators.pattern(GlobalConstants.nombre)]],
      email: [null, [Validators.required, Validators.pattern(GlobalConstants.email)]],
      telefono: [null, [Validators.required, Validators.pattern(GlobalConstants.telefono)]],
      fechaNacimiento: [null, [Validators.required]],  // ✅ NUEVO
      password: [null, [Validators.required, Validators.minLength(6)]],
      confirmPassword: [null, [Validators.required]],
    }, { validators: this.passwordMatchValidator });
    console.log('🟢 Formulario creado:', this.signupForm.value);
  }

  openSpinner(): void {
    console.log('🟡 Abriendo spinner');
    this.spinnerService.open();

    setTimeout(() => {
      console.log('🟡 Cerrando spinner');
      this.spinnerService.hide();
    }, 1000);
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  validateSubmit(): boolean {
    const isValid = this.signupForm.controls['password'].value !== this.signupForm.controls['confirmPassword'].value;
    console.log('🔵 validateSubmit - contraseñas coinciden?', !isValid);
    return isValid;
  }

  handleSubmit(): void {
    console.log('🔵 handleSubmit - Iniciando registro');
    console.log('🔵 Estado del formulario:', {
      valid: this.signupForm.valid,
      dirty: this.signupForm.dirty,
      touched: this.signupForm.touched,
      errors: this.signupForm.errors
    });
    
    // Marcar todos los campos como tocados
    Object.keys(this.signupForm.controls).forEach(field => {
      const control = this.signupForm.get(field);
      control?.markAsTouched({ onlySelf: true });
    });

    this.signupForm.markAsDirty();

    if (this.signupForm.invalid) {
      console.log('🔴 Formulario inválido, no se envía');
      console.log('🔴 Errores del formulario:', this.getFormValidationErrors());
      return;
    }

    var formData = this.signupForm.value;
    
    // ✅ Datos actualizados con los nuevos campos
    var data = {
      nombre: formData.nombre,                    // Nombre de usuario
      nombreCompleto: formData.nombreCompleto,    // ✅ Nombre completo
      email: formData.email,
      telefono: formData.telefono,
      fechaNacimiento: formData.fechaNacimiento,  // ✅ Fecha de nacimiento
      password: formData.password
    }
    
    console.log('🟢 Datos a enviar al backend:', data);
    console.log('🟢 Abriendo spinner');
    this.spinnerService.open();

    this.userService.signup(data).subscribe({
      next: (response: any) => {
        console.log('🟢 Respuesta exitosa del backend:', response);
        this.spinnerService.hide();
        this.responseMessage = response?.message;
        this.toast.success({ 
          detail: "Usuario Registrado correctamente!!", 
          summary: "Éxito",
          duration: 5000 
        });
        console.log('🟢 Redirigiendo a /login');
        setTimeout(() => {
          this.router.navigate(['/login']);
        }, 2000);
      },
      error: (error) => {
        console.error('🔴 Error en el registro:', error);
        this.spinnerService.hide();
        
        if (error.error?.message) {
          if (error.status === 400) {
            console.log('🔴 Error 400:', error.error.message);
            this.toast.error({ 
              detail: error.error.message || "El email ya existe", 
              summary: "Error",
              duration: 5000 
            });
          } else {
            this.toast.error({ 
              detail: error.error?.message || GlobalConstants.genericError, 
              summary: "Error",
              duration: 5000 
            });
          }
          this.responseMessage = error.error?.message;
        } else {
          console.log('🔴 Error genérico');
          this.responseMessage = GlobalConstants.genericError;
          this.toast.error({ 
            detail: GlobalConstants.genericError, 
            summary: "Error",
            duration: 5000 
          });
        }
      }
    });
  }

  getFormValidationErrors(): any {
    const errors: any = {};
    Object.keys(this.signupForm.controls).forEach(key => {
      const controlErrors = this.signupForm.get(key)?.errors;
      if (controlErrors) {
        errors[key] = controlErrors;
      }
    });
    return errors;
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      console.log('🔵 Enter presionado - enviando formulario');
      event.preventDefault();
      this.handleSubmit();
    }
  }

  passwordMatchValidator(formGroup: FormGroup) {
    const password = formGroup.get('password')?.value;
    const confirmPassword = formGroup.get('confirmPassword')?.value;
    if (password !== confirmPassword) {
      formGroup.get('confirmPassword')?.setErrors({ passwordMismatch: true });
    } else {
      formGroup.get('confirmPassword')?.setErrors(null);
    }
  }
}