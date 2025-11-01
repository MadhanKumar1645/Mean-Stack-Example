export interface Employee {
  name: string;
  position: string;
  level: 'junior' | 'mid' | 'senior';
  _id?: string;
  empId?: string;  // Optional string for employee ID
  departmentId?: string; // Reference to department
  departmentName?: string; // Friendly department name for UI
}
