import { Component, OnInit, WritableSignal, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Employee } from '../employee';
import { EmployeeService } from '../employee.service';
import { RouterModule } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';

@Component({
  selector: 'app-employees-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    MatTableModule,
    MatButtonModule,
    MatCardModule,
    MatInputModule,
    MatFormFieldModule
  ],
  styles: [
    `
      table {
        width: 100%;
        margin-top: 1rem;

        button:first-of-type {
          margin-right: 1rem;
        }
      }

      .search-field {
        width: 100%;
        margin-bottom: 1rem;
      }

      .no-results {
        text-align: center;
        padding: 1rem;
        font-style: italic;
        color: #666;
      }
    `,
  ],
  template: `
    <mat-card>
      <mat-card-header>
        <mat-card-title>Employees List</mat-card-title>
      </mat-card-header>
      <mat-card-content>
        <mat-form-field class="search-field">
          <mat-label>Search employees</mat-label>
          <input
            matInput
            placeholder="Search by name, position, level, or ID"
            [(ngModel)]="searchTerm"
            (ngModelChange)="onSearch($event)"
          >
        </mat-form-field>

        <table mat-table [dataSource]="filteredEmployees()">
          <ng-container matColumnDef="col-EmpID">
            <th mat-header-cell *matHeaderCellDef>EmpID</th>
            <td mat-cell *matCellDef="let element">{{ element.empId || element._id }}</td>
          </ng-container>
          <ng-container matColumnDef="col-name">
            <th mat-header-cell *matHeaderCellDef>Name</th>
            <td mat-cell *matCellDef="let element">{{ element.name }}</td>
          </ng-container>
          <ng-container matColumnDef="col-position">
            <th mat-header-cell *matHeaderCellDef>Position</th>
            <td mat-cell *matCellDef="let element">{{ element.position }}</td>
          </ng-container>
          <ng-container matColumnDef="col-department">
            <th mat-header-cell *matHeaderCellDef>Department</th>
            <td mat-cell *matCellDef="let element">{{ element.departmentName }}</td>
          </ng-container>
          <ng-container matColumnDef="col-level">
            <th mat-header-cell *matHeaderCellDef>Level</th>
            <td mat-cell *matCellDef="let element">{{ element.level }}</td>
          </ng-container>
          <ng-container matColumnDef="col-action">
            <th mat-header-cell *matHeaderCellDef>Action</th>
            <td mat-cell *matCellDef="let element">
              <button mat-raised-button [routerLink]="['edit/', element._id]">
                Edit
              </button>
              <button
                mat-raised-button
                color="warn"
                (click)="deleteEmployee(element._id || '')"
              >
                Delete
              </button>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>
        </table>
      </mat-card-content>
      <mat-card-actions>
        <button mat-raised-button color="primary" [routerLink]="['new']">
          Add a New Employee
        </button>
      </mat-card-actions>
    </mat-card>
  `,
})
export class EmployeesListComponent implements OnInit {
  // Will be assigned in ngOnInit from the service signal
  employees$!: WritableSignal<Employee[]>;
  searchTerm = signal('');
  
  filteredEmployees = computed(() => {
    const search = this.searchTerm().toLowerCase();
    return this.employees$()?.filter(employee => 
      employee.name.toLowerCase().includes(search) ||
      employee.position.toLowerCase().includes(search) ||
      employee.level.toLowerCase().includes(search) ||
      (employee.departmentName || '').toLowerCase().includes(search) ||
      (employee.empId || '').toLowerCase().includes(search) ||
      (employee._id?.toString() || '').toLowerCase().includes(search)
    ) || [];
  });

  displayedColumns: string[] = [
    'col-EmpID',
    'col-name',
    'col-position',
    'col-department',
    'col-level',
    'col-action',
  ];

  constructor(private employeesService: EmployeeService) {}

  ngOnInit() {
    this.fetchEmployees();
  }

  onSearch(term: string) {
    this.searchTerm.set(term);
  }

  deleteEmployee(id: string): void {
    this.employeesService.deleteEmployee(id).subscribe({
      next: () => this.fetchEmployees(),
    });
  }

  private fetchEmployees(): void {
    this.employees$ = this.employeesService.employees$;
    this.employeesService.getEmployees();
  }
}
