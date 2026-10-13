import { FormEvent, useEffect, useState } from 'react';
import { Modal } from '../../../components/ui/Modal';
import { apiClient } from '../../../services/api-client';

interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  status: string;
  createdAt: string;
  updatedAt?: string;
  donorProfile?: Record<string, unknown> | null;
  organisation?: Record<string, unknown> | null;
  volunteerProfile?: Record<string, unknown> | null;
  publicUserProfile?: Record<string, unknown> | null;
  ngoStaffProfile?: Record<string, unknown> | null;
}

interface ActivityEntry {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  details?: string | null;
  createdAt: string;
}

type EditableValue = string | boolean;

interface FieldDefinition {
  key: string;
  label: string;
  type?: 'text' | 'email' | 'number' | 'checkbox';
}

const BASE_FIELDS: FieldDefinition[] = [
  { key: 'name', label: 'Name' },
  { key: 'email', label: 'Email', type: 'email' },
  { key: 'phone', label: 'Phone' },
];

const PROFILE_FIELDS: Record<string, FieldDefinition[]> = {
  DONOR: [
    { key: 'donorOrganizationName', label: 'Organisation name' },
    { key: 'donorType', label: 'Donor type' },
    { key: 'donorAddress', label: 'Address' },
    { key: 'donorContactPerson', label: 'Contact person' },
  ],
  REGISTERED_ORGANISATION: [
    { key: 'organisationName', label: 'Organisation name' },
    { key: 'organisationType', label: 'Organisation type' },
    { key: 'organisationContactPerson', label: 'Contact person' },
    { key: 'organisationPhone', label: 'Organisation phone' },
    { key: 'organisationAddress', label: 'Address' },
    { key: 'organisationLicenseInfo', label: 'License information' },
    { key: 'organisationCapacity', label: 'Capacity', type: 'number' },
  ],
  VOLUNTEER: [
    { key: 'volunteerIdentificationInfo', label: 'Identification information' },
    { key: 'volunteerHasVehicle', label: 'Has vehicle', type: 'checkbox' },
    { key: 'volunteerVehicleType', label: 'Vehicle type' },
    { key: 'volunteerVehicleCapacity', label: 'Vehicle capacity' },
    { key: 'volunteerIsAvailable', label: 'Available for tasks', type: 'checkbox' },
  ],
  PUBLIC_USER: [{ key: 'publicAddress', label: 'Address' }],
  CENTRAL_NGO: [{ key: 'ngoDepartment', label: 'Department' }],
};

const ROLE_PROFILE_KEY: Record<string, string> = {
  DONOR: 'donorProfile',
  REGISTERED_ORGANISATION: 'organisation',
  VOLUNTEER: 'volunteerProfile',
  PUBLIC_USER: 'publicUserProfile',
  CENTRAL_NGO: 'ngoStaffProfile',
};

const PROFILE_FIELD_MAP: Record<string, Record<string, string>> = {
  DONOR: {
    donorOrganizationName: 'organizationName',
    donorType: 'donorType',
    donorAddress: 'address',
    donorContactPerson: 'contactPerson',
  },
  REGISTERED_ORGANISATION: {
    organisationName: 'name',
    organisationType: 'orgType',
    organisationContactPerson: 'contactPerson',
    organisationPhone: 'phone',
    organisationAddress: 'address',
    organisationLicenseInfo: 'licenseInfo',
    organisationCapacity: 'capacity',
  },
  VOLUNTEER: {
    volunteerIdentificationInfo: 'identificationInfo',
    volunteerHasVehicle: 'hasVehicle',
    volunteerVehicleType: 'vehicleType',
    volunteerVehicleCapacity: 'vehicleCapacity',
    volunteerIsAvailable: 'isAvailable',
  },
  PUBLIC_USER: { publicAddress: 'address' },
  CENTRAL_NGO: { ngoDepartment: 'department' },
};

function getProfileFields(user: AdminUser): Array<[string, unknown]> {
  const profileKey = ROLE_PROFILE_KEY[user.role];
  const profile = profileKey ? user[profileKey as keyof AdminUser] : null;
  if (!profile || typeof profile !== 'object') return [];
  const fields = Object.entries(profile as Record<string, unknown>);
  if (user.role === 'CENTRAL_NGO') {
    const hub = (profile as Record<string, unknown>).ngo;
    if (hub && typeof hub === 'object') {
      fields.push(...Object.entries(hub as Record<string, unknown>).map(([key, value]) => [`Hub ${key}`, value]));
    }
  }
  return fields;
}

function initialFormValues(user: AdminUser): Record<string, EditableValue> {
  const values: Record<string, EditableValue> = {
    name: user.name,
    email: user.email,
    phone: user.phone || '',
  };
  const profileKey = ROLE_PROFILE_KEY[user.role];
  const profile = profileKey ? user[profileKey as keyof AdminUser] : null;
  const fieldMap = PROFILE_FIELD_MAP[user.role] || {};

  for (const [formKey, profileKeyName] of Object.entries(fieldMap)) {
    const value = profile && typeof profile === 'object'
      ? (profile as Record<string, unknown>)[profileKeyName]
      : undefined;
    values[formKey] = typeof value === 'boolean' ? value : value == null ? '' : String(value);
  }
  return values;
}

export function AdminUserDetailsModal({
  user,
  onClose,
  onSaved,
  startEditing = false,
}: {
  user: AdminUser | null;
  onClose: () => void;
  onSaved: (user: AdminUser) => void;
  startEditing?: boolean;
}) {
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState('');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Record<string, EditableValue>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    if (!user) return;
    setActivity([]);
    setActivityError('');
    setActivityLoading(true);
    apiClient.get(`/admin/users/${user.id}/activity`)
      .then((response) => setActivity(response.data || []))
      .catch((error) => {
        setActivityError(error?.response?.data?.message || 'Could not load this account’s activity.');
      })
      .finally(() => setActivityLoading(false));
    setEditing(startEditing);
    setSaveError('');
    setForm(initialFormValues(user));
  }, [user?.id, startEditing]);

  if (!user) return null;

  const fields = [...BASE_FIELDS, ...(PROFILE_FIELDS[user.role] || [])];

  const updateField = (key: string, value: EditableValue) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setSaveError('');
    setSaving(true);
    const payload: Record<string, EditableValue | number | null> = { ...form };
    if (typeof payload.phone === 'string') payload.phone = payload.phone.trim() || null;
    if (typeof payload.organisationPhone === 'string') payload.organisationPhone = payload.organisationPhone.trim() || null;
    for (const key of ['donorOrganizationName', 'donorAddress', 'donorContactPerson', 'organisationLicenseInfo', 'volunteerIdentificationInfo', 'volunteerVehicleType', 'volunteerVehicleCapacity', 'publicAddress', 'ngoDepartment']) {
      if (payload[key] === '') payload[key] = null;
    }
    if (typeof payload.organisationCapacity === 'string') {
      payload.organisationCapacity = Number(payload.organisationCapacity);
    }

    try {
      const response = await apiClient.patch(`/admin/users/${user.id}`, payload);
      onSaved(response.data);
      setEditing(false);
    } catch (error: any) {
      setSaveError(error?.response?.data?.message || 'Could not update this account.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen={Boolean(user)} onClose={onClose} title="Stakeholder account details" maxWidth="xl">
      <div className="max-h-[75vh] space-y-6 overflow-y-auto pr-1">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h4 className="text-lg font-bold text-slate-900">{user.role === 'PLATFORM_ADMIN' ? 'Admin' : user.name}</h4>
            <p className="text-xs text-slate-500">{user.email}</p>
            <p className="mt-1 text-[11px] font-semibold text-slate-500">{user.role} · {user.status}</p>
          </div>
          <button
            type="button"
            onClick={() => { setEditing((previous) => !previous); setSaveError(''); }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {editing ? 'Cancel edit' : 'Edit details'}
          </button>
        </div>

        {editing ? (
          <form onSubmit={handleSave} className="space-y-4">
            <h5 className="text-sm font-bold text-slate-800">Account and stakeholder profile</h5>
            <div className="grid gap-3 sm:grid-cols-2">
              {fields.map((field) => (
                <label key={field.key} className="space-y-1 text-xs font-semibold text-slate-600">
                  {field.type === 'checkbox' ? (
                    <span className="flex items-center gap-2 pt-5">
                      <input
                        type="checkbox"
                        checked={Boolean(form[field.key])}
                        onChange={(event) => updateField(field.key, event.target.checked)}
                        className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                      />
                      {field.label}
                    </span>
                  ) : (
                    <>
                      {field.label}
                      <input
                        type={field.type || 'text'}
                        min={field.type === 'number' ? 1 : undefined}
                        required={field.key === 'name' || field.key === 'email' || field.key === 'organisationName' || field.key === 'organisationAddress' || field.key === 'organisationContactPerson'}
                        value={String(form[field.key] ?? '')}
                        onChange={(event) => updateField(field.key, event.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal text-slate-800"
                      />
                    </>
                  )}
                </label>
              ))}
            </div>
            {saveError && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{saveError}</p>}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                {saving ? 'Saving…' : 'Save account details'}
              </button>
            </div>
          </form>
        ) : (
          <section className="space-y-3">
            <h5 className="text-sm font-bold text-slate-800">Stakeholder profile</h5>
            <dl className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg bg-slate-50 p-3">
                <dt className="text-[11px] font-semibold uppercase text-slate-500">Phone</dt>
                <dd className="mt-1 text-sm text-slate-800">{user.phone || 'Not provided'}</dd>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <dt className="text-[11px] font-semibold uppercase text-slate-500">Account created</dt>
                <dd className="mt-1 text-sm text-slate-800">{new Date(user.createdAt).toLocaleString()}</dd>
              </div>
              {getProfileFields(user).map(([key, value]) => (
                <div key={key} className="rounded-lg bg-slate-50 p-3">
                  <dt className="text-[11px] font-semibold uppercase text-slate-500">
                    {key.replace(/([A-Z])/g, ' $1')}
                  </dt>
                  <dd className="mt-1 break-words text-sm text-slate-800">
                    {value == null || value === '' ? 'Not provided' : typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value)}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <section className="space-y-3">
          <h5 className="text-sm font-bold text-slate-800">Recorded activity</h5>
          {activityLoading ? (
            <p className="text-xs text-slate-500">Loading activity…</p>
          ) : activityError ? (
            <p role="alert" className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{activityError}</p>
          ) : activity.length === 0 ? (
            <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500">No recorded audit activity for this account.</p>
          ) : (
            <ol className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {activity.map((entry) => (
                <li key={entry.id} className="space-y-1 p-3">
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800">{entry.action}</span>
                    <time className="text-[11px] text-slate-500">{new Date(entry.createdAt).toLocaleString()}</time>
                  </div>
                  <p className="text-xs text-slate-600">{entry.entity} ({entry.entityId})</p>
                  {entry.details && <p className="text-xs text-slate-500">{entry.details}</p>}
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </Modal>
  );
}
