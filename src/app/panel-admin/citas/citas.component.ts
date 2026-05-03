import { Component, AfterViewInit, ViewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { CitaService } from '../../services/cita.service';
import { GlobalConstants } from '../../shared/globalsConstants';
import { DeleteCitaConfirmationComponent } from './delete-cita-confirmation/delete-cita-confirmation.component';

// Interfaz que coincide con la estructura real del backend
interface Cita {
  idCita: number;
  fecha: string;
  hora: string;
  especialidad: {
    id: number;
    nombreEspecialidad: string;
    imagenEspecialidad: string;
  };
  medico: {
    idMedico: number;
    nombreMedico: string;
    especialidadMedico: any;
    telefonoMedico: string;
    edadMedico: number;
  };
  usuario: {
    id: number;
    nombre: string;
    telefono: string;
    email: string;
    password: string;
  };
}

@Component({
  selector: 'app-citas',
  templateUrl: './citas.component.html',
  styleUrls: ['./citas.component.css']
})
export class CitasComponent implements AfterViewInit {
  displayedColumns: string[] = [
    'fecha',
    'hora',
    'especialidad_nombre',
    'medico_nombre',
    'usuario_nombre',
    'edit',
  ];
  dataSource: MatTableDataSource<Cita>;
  responseMessage: any;
  pageSizeOptions: number[] = [5, 10, 25];
  pageSize: number = 5;
  pageIndex: number = 0;
  totalItems: number = 0;
  allCitas: Cita[] = [];
  filteredCitas: Cita[] = [];

  @ViewChild(MatPaginator) paginator!: MatPaginator;

  constructor(
    private dialog: MatDialog,
    private citaService: CitaService
  ) {
    this.dataSource = new MatTableDataSource<Cita>([]);
  }

  ngAfterViewInit(): void {
    this.tableData();
  }

  tableData() {
    this.citaService.getCitasRegistradas().subscribe(
      (response: Cita[]) => {
        console.log('Datos de citas recibidos:', response);
        this.allCitas = response;
        this.filteredCitas = [...response]; // Copia completa
        this.totalItems = response.length;
        this.applyPagination();
      },
      (error: any) => {
        console.error('Error al obtener citas:', error);
        this.responseMessage = error.error?.message || GlobalConstants.genericError;
      }
    );
  }

  applyPagination() {
    const startIndex = this.pageIndex * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    const paginatedData = this.filteredCitas.slice(startIndex, endIndex);
    this.dataSource = new MatTableDataSource<Cita>(paginatedData);
    if (this.paginator) {
      this.dataSource.paginator = this.paginator;
    }
  }

  onPageChange(event: PageEvent) {
    this.pageSize = event.pageSize;
    this.pageIndex = event.pageIndex;
    this.applyPagination();
  }

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value.trim().toLowerCase();
    
    if (!filterValue) {
      // Si no hay filtro, mostrar todos
      this.filteredCitas = [...this.allCitas];
    } else {
      // Aplicar filtro buscando en los campos relevantes
      this.filteredCitas = this.allCitas.filter(cita => {
        // Extraer los valores que queremos buscar
        const fecha = cita.fecha?.toLowerCase() || '';
        const hora = cita.hora?.toLowerCase() || '';
        const especialidad = cita.especialidad?.nombreEspecialidad?.toLowerCase() || '';
        const medico = cita.medico?.nombreMedico?.toLowerCase() || '';
        const usuario = cita.usuario?.nombre?.toLowerCase() || '';
        
        // Verificar si el filtro coincide con algún campo
        return fecha.includes(filterValue) ||
               hora.includes(filterValue) ||
               especialidad.includes(filterValue) ||
               medico.includes(filterValue) ||
               usuario.includes(filterValue);
      });
    }
    
    console.log('Filtro aplicado:', filterValue);
    console.log('Citas filtradas:', this.filteredCitas.length);
    
    this.totalItems = this.filteredCitas.length;
    this.pageIndex = 0; // Reiniciar a primera página
    this.applyPagination();
  }

  handleDeleteAction(cita: any) {
    const dialogRef = this.dialog.open(DeleteCitaConfirmationComponent, {
      data: {
        message: `¿Estás seguro que deseas eliminar la cita del día ${cita.fecha} a las ${cita.hora}?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.deleteCita(cita.idCita);
      }
    });
  }

  deleteCita(idCita: number) {
    this.citaService.delete(idCita).subscribe(
      (response: any) => {
        console.log('Cita eliminada:', response);
        this.tableData(); // Recargar datos después de eliminar
      },
      (error: any) => {
        console.error('Error al eliminar cita:', error);
        this.responseMessage = error.error?.message || GlobalConstants.genericError;
      }
    );
  }

  reloadPage() {
    window.location.reload();
  }
}