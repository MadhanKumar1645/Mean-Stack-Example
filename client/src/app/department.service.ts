import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Department } from './department';

@Injectable({ providedIn: 'root' })
export class DepartmentService {
  private url = 'http://localhost:5200';
  departments$ = signal<Department[]>([]);

  constructor(private http: HttpClient) {}

  loadDepartments() {
    this.http.get<Department[]>(`${this.url}/departments`).subscribe((depts) => {
      this.departments$.set(depts);
    });
  }

  createDepartment(name: string) {
    return this.http.post<Department>(`${this.url}/departments`, { name });
  }
}
