import { Component, OnInit } from '@angular/core';
import { CitaService } from '../../services/cita.service';
import { EspecialidadService } from '../../services/especialidad.service';
import { MedicoService } from '../../services/medico.service';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';
import { NgToastService } from 'ng-angular-popup';
import { SpinnerService } from '../../services/spinner.service';
import * as moment from 'moment';

@Component({
  selector: 'app-reservar-cita',
  templateUrl: './reservar-cita.component.html',
  styleUrls: ['./reservar-cita.component.css'],
})
export class ReservarCitaComponent implements OnInit {
  especialidades: any[] = [];
  medicos: any[] = [];
  medicosFiltrados: any[] = [];
  horasDisponibles: string[] = [];
  citasRegistradas: any[] = [];

  cita = {
    especialidad_id: 0,
    medico_id: 0,
    usuario_id: null as number | null,
    fecha: null as any,
    hora: '',
  };

  fechaMinima: Date;
  fechaMaxima: Date;

  horasPorDia: { [key: number]: string[] } = {
    1: this.generarHoras(8, 21),
    2: this.generarHoras(8, 21),
    3: this.generarHoras(8, 21),
    4: this.generarHoras(8, 21),
    5: this.generarHoras(8, 18),
    6: this.generarHoras(8, 15),
    0: [],
  };

  constructor(
    private citaService: CitaService,
    private especialidadService: EspecialidadService,
    private medicoService: MedicoService,
    private authService: AuthService,
    private router: Router,
    private spinnerService: SpinnerService,
    private toast: NgToastService,
  ) {
    this.fechaMinima = new Date();
    this.fechaMaxima = this.calcularFechaMaxima(this.fechaMinima, 30);
  }

  ngOnInit(): void {
    this.cargarDatosIniciales();
  }

  async cargarDatosIniciales() {
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login']);
      return;
    }

    await this.obtenerCitasRegistradas();
    await this.loadEspecialidades();
  }

  private getDateFromAny(dateValue: any): Date | null {
    if (!dateValue) return null;
    if (moment.isMoment(dateValue)) {
      return dateValue.toDate();
    }
    if (dateValue instanceof Date) {
      return dateValue;
    }
    return null;
  }

  private normalizarFecha(fecha: string): string {
    if (fecha.includes('-')) {
      const partes = fecha.split('-');
      if (
        partes[0].length === 2 &&
        partes[1].length === 2 &&
        partes[2].length === 4
      ) {
        return `${partes[2]}-${partes[1]}-${partes[0]}`;
      }
    }
    return fecha;
  }

  // Formatear hora para el backend (sin segundos)
  private formatearHoraParaBackend(hora: string): string {
    // Si viene como "08:00:00", convertir a "08:00"
    if (hora.includes(':')) {
      const partes = hora.split(':');
      return `${partes[0]}:${partes[1]}`;
    }
    return hora;
  }

  loadEspecialidades(): Promise<void> {
    return new Promise((resolve) => {
      this.especialidadService.getEspecialidad().subscribe(
        (data: any) => {
          this.especialidades = data;
          resolve();
        },
        (error: any) => {
          console.error('Error al cargar especialidades', error);
          resolve();
        },
      );
    });
  }

  loadMedicos(especialidadId: string = '') {
    const id = parseInt(especialidadId);
    if (isNaN(id)) {
      this.medicos = [];
      this.medicosFiltrados = [];
      return;
    }

    this.medicoService.getByEspecialidad(id).subscribe(
      (data: any) => {
        this.medicos = data;
        this.medicosFiltrados = data;
        console.log('Médicos cargados:', this.medicosFiltrados);
      },
      (error: any) => {
        console.error('Error al cargar médicos', error);
        this.medicos = [];
        this.medicosFiltrados = [];
      },
    );
  }

  onSubmit() {
    const idUsuario = this.authService.getIdUsuario();
    if (!idUsuario) {
      this.toast.error({
        detail: 'Usuario no autenticado',
        summary: 'Error',
        duration: 5000,
      });
      return;
    }

    if (!this.cita.fecha) {
      this.toast.error({
        detail: 'Por favor, selecciona una fecha',
        summary: 'Fecha requerida',
        duration: 5000,
      });
      return;
    }

    if (!this.cita.hora) {
      this.toast.error({
        detail: 'Por favor, selecciona una hora',
        summary: 'Hora requerida',
        duration: 5000,
      });
      return;
    }

    this.cita.usuario_id = idUsuario;

    const fechaDate = this.getDateFromAny(this.cita.fecha);
    if (!fechaDate) {
      this.toast.error({
        detail: 'Fecha inválida',
        summary: 'Error',
        duration: 5000,
      });
      return;
    }

    const year = fechaDate.getFullYear();
    const month = (fechaDate.getMonth() + 1).toString().padStart(2, '0');
    const day = fechaDate.getDate().toString().padStart(2, '0');
    const fechaFormateada = `${year}-${month}-${day}`;

    // Formatear hora para el backend (sin segundos)
    const horaFormateada = this.formatearHoraParaBackend(this.cita.hora);

    // Verificar si la cita ya existe
    const citaExistente = this.citasRegistradas.some((cita) => {
      const fechaNormalizada = this.normalizarFecha(cita.fecha);
      return (
        fechaNormalizada === fechaFormateada &&
        cita.medico.idMedico === this.cita.medico_id &&
        cita.hora === horaFormateada
      );
    });

    if (citaExistente) {
      this.toast.error({
        detail: 'Esta cita ya está reservada. Por favor, selecciona otra hora.',
        summary: 'Cita no disponible',
        duration: 5000,
      });
      return;
    }

    const citaParaEnviar = {
      especialidad_id: Number(this.cita.especialidad_id),
      medico_id: Number(this.cita.medico_id),
      usuario_id: Number(idUsuario),
      fecha: fechaFormateada,
      hora: horaFormateada, // Enviar hora sin segundos
    };

    console.log('Enviando cita:', citaParaEnviar);

    this.citaService.addNewCita(citaParaEnviar).subscribe(
      (response: any) => {
        console.log('Cita registrada exitosamente', response);
        this.toast.success({
          detail: 'Cita Reservada con Éxito!!',
          summary: response.message || 'Cita reservada correctamente',
          duration: 5000,
        });
        this.obtenerCitasRegistradas();
        setTimeout(() => {
          this.router.navigate(['/home/inicio']);
        }, 2000);
      },
      (error: any) => {
        console.error('Error registrando la cita', error);

        let mensajeError =
          'Ha ocurrido un error. Por favor, inténtalo de nuevo.';

        if (error.error && typeof error.error === 'string') {
          mensajeError = error.error;
        } else if (error.error && error.error.message) {
          mensajeError = error.error.message;
        } else if (error.status === 409) {
          mensajeError =
            'Esta hora ya no está disponible. Por favor, selecciona otra.';
          this.obtenerCitasRegistradas();
          this.cita.hora = '';
          this.actualizarHorasDisponibles();
        }

        this.toast.error({
          detail: mensajeError,
          summary: 'Error al reservar cita',
          duration: 5000,
        });
      },
    );
  }

  onEspecialidadChange(event: Event) {
    const target = event.target as HTMLSelectElement;
    const especialidadId = parseInt(target.value);

    this.cita.especialidad_id = especialidadId;

    if (especialidadId && especialidadId !== 0) {
      this.loadMedicos(especialidadId.toString());
    } else {
      this.medicosFiltrados = [];
    }

    this.cita.medico_id = 0;
    this.cita.fecha = null;
    this.cita.hora = '';
    this.horasDisponibles = [];
  }

  onMedicoChange() {
    this.cita.medico_id = Number(this.cita.medico_id);
    this.cita.hora = '';
    this.cita.fecha = null;
    this.horasDisponibles = [];
    console.log('Médico seleccionado:', this.cita.medico_id);
  }

  onFechaChange() {
    this.cita.hora = '';
    this.actualizarHorasDisponibles();
  }

  isFormValid(): boolean {
    return (
      this.cita.especialidad_id !== 0 &&
      this.cita.medico_id !== 0 &&
      this.cita.fecha !== null &&
      this.cita.hora !== ''
    );
  }

  generarHoras(horaInicio: number, horaFin: number): string[] {
    const horas: string[] = [];
    for (let hora = horaInicio; hora <= horaFin; hora++) {
      // Generar horas en formato HH:MM (sin segundos)
      horas.push(`${hora.toString().padStart(2, '0')}:00`);
    }
    return horas;
  }

  calcularFechaMaxima(fecha: Date, dias: number): Date {
    const fechaMax = new Date(fecha);
    fechaMax.setDate(fechaMax.getDate() + dias);
    return fechaMax;
  }

  obtenerCitasRegistradas(): Promise<void> {
    return new Promise((resolve) => {
      this.citaService.getCitasRegistradas().subscribe(
        (data: any[]) => {
          this.citasRegistradas = data;
          console.log(
            'Citas registradas cargadas:',
            this.citasRegistradas.length,
          );
          console.log('Detalle de citas:', this.citasRegistradas);
          resolve();
        },
        (error: any) => {
          console.error('Error al obtener las citas registradas', error);
          resolve();
        },
      );
    });
  }

  actualizarHorasDisponibles() {
    if (!this.cita.fecha || !this.cita.medico_id || this.cita.medico_id === 0) {
      this.horasDisponibles = [];
      return;
    }

    const fechaDate = this.getDateFromAny(this.cita.fecha);
    if (!fechaDate) {
      this.horasDisponibles = [];
      return;
    }

    const diaSemana = fechaDate.getDay();
    const horasTotales = this.horasPorDia[diaSemana];

    if (!horasTotales || horasTotales.length === 0) {
      this.horasDisponibles = [];
      return;
    }

    const fechaStr = this.formatDate(fechaDate);
    const usuarioId = this.authService.getIdUsuario();

    console.log(
      `Buscando citas para: fecha=${fechaStr}, medico_id=${this.cita.medico_id}, usuario_id=${usuarioId}`,
    );

    // Filtrar citas ocupadas por el médico
    const citasOcupadasMedico = this.citasRegistradas.filter((cita) => {
      const fechaNormalizada = this.normalizarFecha(cita.fecha);
      const coincide =
        fechaNormalizada === fechaStr &&
        cita.medico.idMedico === this.cita.medico_id;
      if (coincide) {
        console.log(`Cita ocupada por médico: ${cita.hora}`);
      }
      return coincide;
    });

    // Filtrar citas ocupadas por el paciente (con cualquier médico)
    const citasOcupadasPaciente = this.citasRegistradas.filter((cita) => {
      const fechaNormalizada = this.normalizarFecha(cita.fecha);
      const coincide =
        fechaNormalizada === fechaStr && cita.usuario.id === usuarioId;
      if (coincide) {
        console.log(
          `Cita ocupada por paciente: ${cita.hora} con médico: ${cita.medico.nombreMedico}`,
        );
      }
      return coincide;
    });

    // Combinar horas ocupadas de ambas fuentes
    const horasOcupadasMedico = citasOcupadasMedico.map((cita) => cita.hora);
    const horasOcupadasPaciente = citasOcupadasPaciente.map(
      (cita) => cita.hora,
    );
    const todasHorasOcupadas = [
      ...new Set([...horasOcupadasMedico, ...horasOcupadasPaciente]),
    ];

    console.log('Horas ocupadas por médico:', horasOcupadasMedico);
    console.log('Horas ocupadas por paciente:', horasOcupadasPaciente);
    console.log('Todas horas ocupadas:', todasHorasOcupadas);

    this.horasDisponibles = horasTotales.filter(
      (hora: string) => !todasHorasOcupadas.includes(hora),
    );
    console.log('Horas disponibles:', this.horasDisponibles);
  }

  formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  fechaFilter = (date: any): boolean => {
    if (!date) return false;

    let dateObj: Date;
    if (moment.isMoment(date)) {
      dateObj = date.toDate();
    } else if (date instanceof Date) {
      dateObj = date;
    } else {
      return false;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (dateObj < today) return false;

    const maxDate = this.calcularFechaMaxima(new Date(), 30);
    if (dateObj > maxDate) return false;

    const diaSemana = dateObj.getDay();
    const horasDelDia = this.horasPorDia[diaSemana];

    return horasDelDia && horasDelDia.length > 0;
  };
}
