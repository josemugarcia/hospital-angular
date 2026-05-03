import { Component, AfterViewInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { UserService } from '../../services/user.service';
import { Router } from '@angular/router';
import { GlobalConstants } from '../../shared/globalsConstants';
import { MatTableDataSource } from '@angular/material/table';
import { EddUserComponent } from './edd-user/edd-user.component';
import { DeleteConfirmationComponent } from '../medicos/delete-confirmation/delete-confirmation.component';
import { ConfirmPasswordDialogComponent } from './confirm-password-dialog/confirm-password-dialog.component';
import { PageEvent } from '@angular/material/paginator';

interface User {
  id: number;
  nombre: string;           // Nombre de usuario
  nombreCompleto: string;  // ✅ NUEVO
  telefono: string;
  email: string;
  estado: boolean;
  edad: number;            // ✅ NUEVO
  password?: string;
}

@Component({
  selector: 'app-users',
  templateUrl: './users.component.html',
  styleUrls: ['./users.component.css'],
})
export class UsersComponent implements AfterViewInit {
  // ✅ Actualizar columnas
  displayedColumns: string[] = [
    'nombreCompleto',   // ✅ Nombre completo
    'nombre',           // ✅ Nombre de usuario
    'email',
    'telefono',
    'edad',             // ✅ Edad
    'estado',
    'edit',
  ];
  
  dataSource: MatTableDataSource<User>;
  responseMessage: any;
  showPassword: boolean = false;
  pageSizeOptions: number[] = [5, 10, 25];

  pageSize: number = 5;
  pageIndex: number = 0;
  totalItems: number = 0;
  allUsers: User[] = [];
  filteredUsers: User[] = [];

  constructor(
    private dialog: MatDialog,
    private userService: UserService,
    private router: Router
  ) {
    this.dataSource = new MatTableDataSource<User>([]);
  }

  ngAfterViewInit(): void {
    this.tableData();
  }

  tableData() {
    this.userService.getListaUsuarios().subscribe(
      (response: User[]) => {
        console.log('Usuarios recibidos:', response); // ✅ Para depurar
        this.allUsers = response;
        this.filteredUsers = response;
        this.totalItems = response.length;
        this.applyPagination();
      },
      (error: any) => {
        this.responseMessage = error.error?.message || GlobalConstants.genericError;
      }
    );
  }

  onPageChange(event: PageEvent) {
    this.pageSize = event.pageSize;
    this.pageIndex = event.pageIndex;
    this.applyPagination();
  }

  applyPagination() {
    const startIndex = this.pageIndex * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    const paginatedData = this.filteredUsers.slice(startIndex, endIndex);
    this.dataSource = new MatTableDataSource<User>(paginatedData);
  }

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value.trim().toLowerCase();
    this.filteredUsers = this.allUsers.filter(user => {
      const nombreCompleto = user.nombreCompleto ? user.nombreCompleto.toLowerCase() : '';
      const nombre = user.nombre ? user.nombre.toLowerCase() : '';
      const email = user.email ? user.email.toLowerCase() : '';
      const telefono = user.telefono ? user.telefono.toString().toLowerCase() : '';
  
      return (
        nombreCompleto.includes(filterValue) ||
        nombre.includes(filterValue) ||
        email.includes(filterValue) ||
        telefono.includes(filterValue)
      );
    });
    this.totalItems = this.filteredUsers.length;
    this.pageIndex = 0;
    this.applyPagination();
  }

  handleEditAction(usuario: any) {
    const dialogRef = this.dialog.open(ConfirmPasswordDialogComponent, {
      width: '300px',
      data: { usuario },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        const editDialogRef = this.dialog.open(EddUserComponent, {
          data: {
            action: 'Edit',
            data: usuario,
          },
        });

        editDialogRef.afterClosed().subscribe((result) => {
          if (result) {
            this.tableData();
          }
        });
      }
    });
  }

  handleDeleteAction(usuario: any) {
    const dialogRef = this.dialog.open(DeleteConfirmationComponent, {
      data: {
        message: `¿Estás seguro que deseas eliminar al usuario ${usuario.nombreCompleto || usuario.nombre}?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.deleteUser(usuario.id);
      }
    });
  }

  deleteUser(id: number) {
    this.userService.delete(id).subscribe(
      (response: any) => {
        this.tableData();
        this.reloadPage();
      },
      (error: any) => {
        this.responseMessage = error.error?.message || GlobalConstants.genericError;
      }
    );
  }

  onChange(checked: boolean, userId: number): void {
    this.userService.updateUserStatus(userId, checked).subscribe(
      (response) => {
        console.log('Estado actualizado correctamente', response);
      },
      (error) => {
        console.error('Error al actualizar el estado', error);
      }
    );
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  reloadPage() {
    window.location.reload();
  }
}