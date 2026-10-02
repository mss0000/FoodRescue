export interface RegisteredOrganisation {
  id: string;
  name: string;
  orgType: string;
  contactPerson: string;
  phone: string;
  address: string;
  capacity?: number;
  status: 'PENDING_VERIFICATION' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
}

export interface OrganisationRequirement {
  id: string;
  organisationId: string;
  quantity: number;
  requiredBy?: string;
  priority: number;
  specialNotes?: string;
}
