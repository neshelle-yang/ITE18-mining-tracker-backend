export class UpdateWorkOrderDto {
  equipmentId?: number;
  assignedEmployeeId?: number | null;
  issueDescription?: string;
  priorityId?: number;
  status?: 'Open' | 'In Progress' | 'On Hold' | 'Completed' | 'Cancelled';
  resolvedAt?: string | Date | null;
}
