import { Component, EventEmitter, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MedicoService } from '../../../services/medico.service';
import { EspecialidadService } from '../../../services/especialidad.service';
import { GlobalConstants } from '../../../shared/globalsConstants';
import { NgToastService } from 'ng-angular-popup';
@Component({
  selector: 'app-add-edd-medico',
  templateUrl: './add-edd-medico.component.html',
  styleUrls: ['./add-edd-medico.component.css'],
})
export class AddEddMedicoComponent implements OnInit {
  onAddMedico = new EventEmitter();
  onEditMedico = new EventEmitter();
  medicoForm: FormGroup;
  dialogAction: string = '';
  action: string = 'Añadir';
  responseMessage: string = '';
  especialidades: any = [];
   fechaMaximaNacimiento: Date;  // ✅ Nueva propiedad
  fechaMinimaNacimiento: Date;

  errorMessage: string = '';
   selectedFile: File | null = null;
  previewImage: string | null = null;

  constructor(
    @Inject(MAT_DIALOG_DATA) public dialogData: any,
    private formBuilder: FormBuilder,
    private medicoService: MedicoService,
    public dialogRef: MatDialogRef<AddEddMedicoComponent>,
    private toast: NgToastService,
    private especialidadService: EspecialidadService,
  ) {
    this.medicoForm = this.formBuilder.group({
      nombreMedico: [
        null,
        [Validators.required, Validators.pattern(GlobalConstants.nombreMedico)],
      ],
      especialidadId: [null, [Validators.required]],
      telefonoMedico: [
        null,
        [Validators.required, Validators.pattern(GlobalConstants.telefono)],
      ],
      fechaNacimiento: [null, [Validators.required]], // ✅ Cambiar edadMedico por fechaNacimiento
      imagenMedico: [null],
      idMedico: [null],
    });
  const hoy = new Date();
    this.fechaMaximaNacimiento = new Date(hoy.getFullYear() - 25, hoy.getMonth(), hoy.getDate());
    this.fechaMinimaNacimiento = new Date(hoy.getFullYear() - 70, hoy.getMonth(), hoy.getDate());
  }

  ngOnInit(): void {
    if (this.dialogData) {
      this.dialogAction = this.dialogData.action;
      if (this.dialogAction === 'Edit') {
        this.action = 'Update';
        this.medicoForm.patchValue(this.dialogData.data);
      }
    }
    this.getEspecialidades();
  }

  getEspecialidades() {
    this.especialidadService.getEspecialidad().subscribe(
      (response: any) => {
        this.especialidades = response;
      },
      (error: any) => {
        this.responseMessage =
          error.error?.message || GlobalConstants.genericError;
      },
    );
  }

  handleSubmit() {
    if (this.medicoForm.invalid) {
      this.medicoForm.markAllAsTouched();
      return;
    }

    if (this.dialogAction === 'Edit') {
      this.edit();
    } else {
      this.add();
    }
  }

 add() {
  if (this.medicoForm.invalid) {
    this.medicoForm.markAllAsTouched();
    return;
  }

  const formValues = this.medicoForm.value;
  
  // ✅ Verificar que todos los campos estén presentes
  console.log('Datos del formulario:', formValues);
  
  // Validar fecha de nacimiento
  if (!formValues.fechaNacimiento) {
    this.toast.error({
      detail: 'Por favor, selecciona una fecha de nacimiento.',
      summary: 'Campo requerido',
      duration: 5000,
    });
    return;
  }
  
  // Validar imagen
  if (!this.selectedFile && !formValues.imagenMedico) {
    this.toast.error({
      detail: 'Por favor, selecciona una imagen.',
      summary: 'Campo requerido',
      duration: 5000,
    });
    return;
  }
  
  const data = {
    nombreMedico: formValues.nombreMedico,
    especialidadId: formValues.especialidadId,
    telefonoMedico: formValues.telefonoMedico,
    fechaNacimiento: formValues.fechaNacimiento,  // ✅ Asegurar que se envía
    imagenMedico: this.selectedFile ? this.selectedFile.name : formValues.imagenMedico,  // ✅ Usar el nombre del archivo
  };
  
  console.log('Datos a enviar al backend:', data);

  this.medicoService.add(data).subscribe(
    (response: any) => {
      console.log('Respuesta:', response);
      this.dialogRef.close();
      this.onAddMedico.emit();
      this.toast.success({
        detail: 'Médico añadido correctamente',
        summary: 'Éxito',
        duration: 3000,
      });
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    },
    (error) => {
      console.error('Error:', error);
      this.toast.error({
        detail: error.error?.message || 'Error al añadir médico',
        summary: 'Error',
        duration: 5000,
      });
    }
  );
}

 edit() {
  if (this.medicoForm.invalid) {
    this.medicoForm.markAllAsTouched();
    return;
  }

  const formData = this.medicoForm.value;

  // Busca la especialidad por su ID
  const especialidad = this.especialidades.find(
    (esp: any) => esp.id === formData.especialidadId,
  );

  if (!especialidad) {
    console.error('Especialidad no encontrada. ID:', formData.especialidadId);
    this.toast.error({
      detail: 'Especialidad no encontrada.',
      summary: 'Error',
      duration: 5000,
    });
    return;
  }

  if (!formData.idMedico) {
    console.error('El ID del médico no está definido.');
    this.toast.error({
      detail: 'ID del médico no definido.',
      summary: 'Error',
      duration: 5000,
    });
    return;
  }

  // ✅ CORREGIDO: Enviar los campos correctos
  const data = {
    idMedico: formData.idMedico,
    nombreMedico: formData.nombreMedico,
    especialidadId: especialidad.id,
    telefonoMedico: formData.telefonoMedico,
    fechaNacimiento: formData.fechaNacimiento,  // ✅ Enviar fechaNacimiento
    imagenMedico: formData.imagenMedico,
  };

  console.log('Datos a enviar para edición:', data);

  this.medicoService.update(data).subscribe(
    (response: any) => {
      this.dialogRef.close();
      this.onEditMedico.emit();
      this.toast.success({
        detail: 'Médico actualizado correctamente',
        summary: 'Éxito',
        duration: 3000,
      });
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    },
    (error) => {
      console.error('Error en actualización:', error);
      let mensajeError = error.error?.message || GlobalConstants.genericError;
      this.toast.error({
        detail: mensajeError,
        summary: 'Error al actualizar',
        duration: 5000,
      });
    },
  );
}

 
onFileChange(event: any) {
  const file = event.target.files[0];
  if (file) {
    this.selectedFile = file;
    // ✅ Guardar el nombre del archivo en el formulario
    this.medicoForm.patchValue({
      imagenMedico: file.name,
    });
    this.medicoForm.get('imagenMedico')?.updateValueAndValidity();
    
    // Vista previa
    const reader = new FileReader();
    reader.onload = (e: any) => {
      this.previewImage = e.target.result;
    };
    reader.readAsDataURL(file);
    
    console.log('Imagen seleccionada:', file.name);
  }
}


  reloadPage() {
    window.location.reload();
  }
}
